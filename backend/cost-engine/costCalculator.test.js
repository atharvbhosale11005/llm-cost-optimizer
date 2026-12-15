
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



const {
    calculateCachingCost
} = require("./costCalculator");

const cachingPricing = {
    input_price_per_million: "8.000000",
    cached_input_price_per_million: "0.200000",
    cache_write_price_per_million: "10.000000"
};

const cachingWorkload = {
    requestsPerMonth: 100000,
    inputTokensPerRequest: 1000
};

// Test 6: Correct caching cost calculation
test("calculates caching cost correctly", () => {
    const result = calculateCachingCost(
        cachingWorkload,
        cachingPricing,
        {
            repeatedPrefixShare: 0.5,
            cacheWriteShare: 0.1
        }
    );

    assert.equal(result.normalInputCost, 400);
    assert.equal(result.cachedInputCost, 9);
    assert.equal(result.cacheWriteCost, 50);
    assert.equal(result.totalInputCost, 459);
});

// Test 7: Zero repeated prefix
test("uses normal input pricing when repeated prefix is zero", () => {
    const result = calculateCachingCost(
        cachingWorkload,
        cachingPricing,
        {
            repeatedPrefixShare: 0,
            cacheWriteShare: 0
        }
    );

    assert.equal(result.totalInputCost, 800);
});

// Test 8: Rejects invalid repeated prefix share
test("rejects repeated prefix share above 100 percent", () => {
    assert.throws(
        () => calculateCachingCost(
            cachingWorkload,
            cachingPricing,
            {
                repeatedPrefixShare: 1.5,
                cacheWriteShare: 0.1
            }
        ),
        /Repeated prefix share/
    );
});

// Test 9: Rejects missing cached input price
test("rejects missing cached input price", () => {
    assert.throws(
        () => calculateCachingCost(
            cachingWorkload,
            {
                ...cachingPricing,
                cached_input_price_per_million: null
            },
            {
                repeatedPrefixShare: 0.5,
                cacheWriteShare: 0.1
            }
        ),
        /Cached input price is unavailable/
    );
});

// Test 10: Rejects cache write when price is unavailable
test("rejects cache writes without a cache write price", () => {
    assert.throws(
        () => calculateCachingCost(
            cachingWorkload,
            {
                ...cachingPricing,
                cache_write_price_per_million: null
            },
            {
                repeatedPrefixShare: 0.5,
                cacheWriteShare: 0.1
            }
        ),
        /Cache write price is unavailable/
    );
});




const {
    calculateBatchCost
} = require("./costCalculator");

const batchWorkload = {
    requestsPerMonth: 100000,
    inputTokensPerRequest: 1000,
    outputTokensPerRequest: 500
};

const batchPricing = {
    input_price_per_million: "8.000000",
    output_price_per_million: "40.000000",
    batch_input_price_per_million: "4.000000",
    batch_output_price_per_million: "20.000000"
};

// Test 11: Correct batch calculation
test("calculates batch cost correctly", () => {
    const result = calculateBatchCost(
        batchWorkload,
        batchPricing,
        { batchEligibleShare: 0.5 }
    );

    assert.equal(result.standardCost, 1400);
    assert.equal(result.batchCost, 700);
    assert.equal(result.totalCost, 2100);
    assert.equal(result.savings, 700);
});

// Test 12: Zero batch-eligible traffic
test("returns normal cost when batch eligibility is zero", () => {
    const result = calculateBatchCost(
        batchWorkload,
        batchPricing,
        { batchEligibleShare: 0 }
    );

    assert.equal(result.batchCost, 0);
    assert.equal(result.totalCost, 2800);
    assert.equal(result.savings, 0);
});

// Test 13: All traffic uses batch pricing
test("calculates cost when all traffic is batch eligible", () => {
    const result = calculateBatchCost(
        batchWorkload,
        batchPricing,
        { batchEligibleShare: 1 }
    );

    assert.equal(result.standardCost, 0);
    assert.equal(result.batchCost, 1400);
    assert.equal(result.totalCost, 1400);
    assert.equal(result.savings, 1400);
});

// Test 14: Rejects invalid batch percentage
test("rejects batch eligibility above 100 percent", () => {
    assert.throws(
        () => calculateBatchCost(
            batchWorkload,
            batchPricing,
            { batchEligibleShare: 1.5 }
        ),
        /Batch eligible share/
    );
});

// Test 15: Rejects missing batch prices
test("rejects missing batch prices", () => {
    assert.throws(
        () => calculateBatchCost(
            batchWorkload,
            {
                ...batchPricing,
                batch_input_price_per_million: null
            },
            { batchEligibleShare: 0.5 }
        ),
        /Valid batch prices are unavailable/
    );
});
