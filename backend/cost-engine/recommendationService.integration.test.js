
const test = require("node:test");
const assert = require("node:assert/strict");

const pool = require("../config/db");
const {
    recommendCheaperModels
} = require("./recommendationService");

test("recommendation engine returns valid cheaper alternatives", async () => {
    const date = new Date().toISOString().slice(0, 10);

    // Find an active model with a chat quality classification and pricing.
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

    assert.ok(
        result.rows.length > 0,
        "No active chat model with current pricing was found."
    );

    const response = await recommendCheaperModels({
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

    assert.ok(response.currentModel);
    assert.equal(response.taskType, "chat");
    assert.equal(
        response.qualityRequirement,
        "cheapest_that_works"
    );

    assert.ok(Array.isArray(response.recommendations));
    assert.ok(response.recommendations.length <= 3);

    for (const recommendation of response.recommendations) {
        assert.ok(
            recommendation.monthlyCost <
            response.currentModel.monthlyCost
        );

        assert.ok(recommendation.monthlySavings > 0);

        assert.ok(
            ["small", "mid_tier", "frontier"].includes(
                recommendation.qualityTier
            )
        );
    }

    for (
        let i = 1;
        i < response.recommendations.length;
        i++
    ) {
        assert.ok(
            response.recommendations[i - 1].monthlySavings >=
            response.recommendations[i].monthlySavings
        );
    }

    console.log(
        "Recommendation result:",
        JSON.stringify(response, null, 2)
    );
});

test("recommendation engine rejects unsupported task types", async () => {
    await assert.rejects(
        recommendCheaperModels({
            currentModelId: "test-id",
            workload: {
                requestsPerMonth: 100,
                inputTokensPerRequest: 100,
                outputTokensPerRequest: 100
            },
            taskType: "unsupported_task",
            qualityRequirement: "cheapest_that_works"
        }),
        /Unsupported task type/
    );
});

test.after(async () => {
    await pool.end();
});
