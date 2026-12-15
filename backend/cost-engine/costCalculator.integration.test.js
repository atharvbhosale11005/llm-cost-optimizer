
const test = require("node:test");
const assert = require("node:assert/strict");

const pool = require("../config/db");

const {
    calculateModelWorkloadCost
} = require("./costCalculator");

const modelId = "d99e3030-4619-4060-bcf4-300bb653e302";

const workload = {
    requestsPerMonth: 100000,
    inputTokensPerRequest: 1000,
    outputTokensPerRequest: 500
};

const pricingOptions = {
    pricingTier: "standard",
    cacheDurationMinutes: 5,
    date: "2026-12-15"
};

// Test 1: Database pricing and cost calculation
test("calculates workload cost using database pricing", async () => {
    const result = await calculateModelWorkloadCost(
        modelId,
        workload,
        pricingOptions
    );

    assert.equal(result.inputCost, 800);
    assert.equal(result.outputCost, 2000);
    assert.equal(result.totalMonthlyCost, 2800);
});

// Test 2: Rejects an unknown model
test("rejects an unknown model ID", async () => {
    await assert.rejects(
        calculateModelWorkloadCost(
            "00000000-0000-4000-8000-000000000000",
            workload,
            pricingOptions
        ),
        /No active pricing record found/
    );
});

// Test 3: Rejects invalid workload
test("rejects negative request counts", async () => {
    await assert.rejects(
        calculateModelWorkloadCost(
            modelId,
            { ...workload, requestsPerMonth: -100 },
            pricingOptions
        ),
        /Requests per month/
    );
});

// Test 4: Rejects missing pricing configuration
test("rejects a model without matching cache duration", async () => {
    await assert.rejects(
        calculateModelWorkloadCost(
            modelId,
            workload,
            {
                ...pricingOptions,
                cacheDurationMinutes: 999
            }
        ),
        /No active pricing record found/
    );
});

// Close the database connection after all tests
test.after(async () => {
    await pool.end();
});
