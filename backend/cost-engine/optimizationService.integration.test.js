
const test = require("node:test");
const assert = require("node:assert/strict");

const pool = require("../config/db");
const { optimizeWorkload } = require("./optimizationService");

test("optimization service returns a complete cost report", async () => {
    const date = new Date().toISOString().slice(0, 10);

    const result = await pool.query(
        `
        SELECT m.id
        FROM models m
        JOIN model_task_tiers mt
            ON mt.model_id = m.id
        JOIN pricing p
            ON p.model_id = m.id
        WHERE m.is_active = TRUE
          AND mt.task_type = 'chat'
          AND p.pricing_tier = 'standard'
          AND p.effective_from <= $1
          AND (
              p.effective_to IS NULL
              OR p.effective_to >= $1
          )
        ORDER BY
            (
                p.input_price_per_million +
                p.output_price_per_million
            ) DESC
        LIMIT 1
        `,
        [date]
    );

    assert.ok(result.rows.length > 0);

    const report = await optimizeWorkload({
        currentModelId: result.rows[0].id,
        workload: {
            requestsPerMonth: 100000,
            inputTokensPerRequest: 1000,
            outputTokensPerRequest: 500
        },
        taskType: "chat",
        qualityRequirement: "cheapest_that_works",
        pricingOptions: {
            pricingTier: "standard",
            date
        }
    });

    assert.ok(report.currentMonthlyCost >= 0);
    assert.ok(report.optimizedMonthlyCost >= 0);
    assert.ok(Number.isFinite(report.monthlySavings));
    assert.ok(Number.isFinite(report.annualSavings));
    assert.ok(Array.isArray(report.recommendations));
    assert.ok(report.optimizationBreakdown);
    assert.ok(report.trafficAllocation);

    assert.equal(
        report.annualSavings,
        Number((report.monthlySavings * 12).toFixed(6))
    );

    console.log(
        "Optimization service report:",
        JSON.stringify(report, null, 2)
    );
});

test("optimization service rejects invalid traffic allocation", async () => {
    await assert.rejects(
        optimizeWorkload({
            currentModelId: "test-id",
            workload: {},
            taskType: "chat",
            qualityRequirement: "cheapest_that_works",
            routingShare: 0.8,
            batchShare: 0.5
        }),
        /cannot exceed 100%/
    );
});

test.after(async () => {
    await pool.end();
});
