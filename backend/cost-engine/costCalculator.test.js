
const test = require("node:test");
const assert = require("node:assert/strict");

const { calculateWorkloadCost } = require("./costCalculator");

const workload = {
    requestsPerMonth: 100000,
    inputTokensPerRequest: 1000,
    outputTokensPerRequest: 500
};

const pricing = {
    input_price_per_million: 0.33,
    output_price_per_million: 0.71
};

// Test 1: Normal cost calculation
test("calculates monthly workload cost correctly", () => {
    const result = calculateWorkloadCost(workload, pricing);

    assert.equal(result.inputCost, 33);
    assert.equal(result.outputCost, 35.5);
    assert.equal(result.totalMonthlyCost, 68.5);
});

// Test 2: Zero requests
test("returns zero cost when requests are zero", () => {
    const result = calculateWorkloadCost(
        { ...workload, requestsPerMonth: 0 },
        pricing
    );

    assert.equal(result.totalMonthlyCost, 0);
});

// Test 3: Zero tokens
test("returns zero cost when token counts are zero", () => {
    const result = calculateWorkloadCost(
        {
            ...workload,
            inputTokensPerRequest: 0,
            outputTokensPerRequest: 0
        },
        pricing
    );

    assert.equal(result.totalMonthlyCost, 0);
});

// Test 4: Rejects negative requests
test("rejects negative request counts", () => {
    assert.throws(
        () => calculateWorkloadCost(
            { ...workload, requestsPerMonth: -100 },
            pricing
        ),
        /Requests per month/
    );
});

// Test 5: Rejects invalid prices
test("rejects invalid input prices", () => {
    assert.throws(
        () => calculateWorkloadCost(
            workload,
            { ...pricing, input_price_per_million: -1 }
        ),
        /Input price/
    );
});
