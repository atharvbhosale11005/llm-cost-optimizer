
const test = require("node:test");
const assert = require("node:assert/strict");

const {
    calculateCombinedOptimization
} = require("./combinedOptimizer");

const workload = {
    requestsPerMonth: 1000,
    inputTokensPerRequest: 1000,
    outputTokensPerRequest: 500
};

const currentPricing = {
    input_price_per_million: 1,
    output_price_per_million: 2,
    batch_input_price_per_million: 0.5,
    batch_output_price_per_million: 1
};

const optimizedPricing = {
    input_price_per_million: 0.5,
    output_price_per_million: 1,
    batch_input_price_per_million: 0.25,
    batch_output_price_per_million: 0.5
};

test("calculates normal workload cost and discount", () => {
    const result = calculateCombinedOptimization({
        workload,
        currentPricing
    });

    assert.equal(result.baselineMonthlyCost, 2);
    assert.equal(result.preDiscountCost, 2);
    assert.equal(result.meterlineDiscount, 0.4);
    assert.equal(result.optimizedMonthlyCost, 1.6);
    assert.equal(result.totalMonthlySavings, 0.4);
});

test("calculates model downgrade savings", () => {
    const result = calculateCombinedOptimization({
        workload,
        currentPricing,
        optimizedPricing
    });

    assert.equal(result.baselineMonthlyCost, 2);
    assert.equal(result.optimizedBaseCost, 1);
    assert.equal(result.modelDowngradeSavings, 1);
    assert.equal(result.preDiscountCost, 1);
    assert.equal(result.optimizedMonthlyCost, 0.8);
    assert.equal(result.totalMonthlySavings, 1.2);
});

test("calculates partial routing without overlapping traffic", () => {
    const routedPricing = {
        input_price_per_million: 0.2,
        output_price_per_million: 0.5
    };

    const result = calculateCombinedOptimization({
        workload,
        currentPricing,
        optimizedPricing,
        routedPricing,
        routingShare: 0.3
    });

    assert.equal(result.trafficAllocation.routedShare, 0.3);
    assert.equal(result.trafficAllocation.batchShare, 0);
    assert.equal(result.trafficAllocation.standardShare, 0.7);
    assert.ok(result.routingSavings > 0);
});

test("calculates batch savings on a separate traffic share", () => {
    const result = calculateCombinedOptimization({
        workload,
        currentPricing,
        optimizedPricing,
        batchShare: 0.3
    });

    assert.equal(result.trafficAllocation.batchShare, 0.3);
    assert.equal(result.trafficAllocation.standardShare, 0.7);
    assert.ok(result.batchSavings > 0);
});

test("rejects routing and batch shares above 100%", () => {
    assert.throws(
        () => calculateCombinedOptimization({
            workload,
            currentPricing,
            routingShare: 0.7,
            batchShare: 0.4,
            routedPricing: optimizedPricing
        }),
        /cannot exceed 100%/
    );
});

test("calculates caching without cache writes", () => {
    const result = calculateCombinedOptimization({
        workload,
        currentPricing,
        optimizedPricing,
        cacheOptions: {
            repeatedPrefixShare: 0.5,
            cacheWriteShare: 0
        },
        cachePricing: {
            cached_input_price_per_million: 0.1,
            cache_write_price_per_million: null
        }
    });

    assert.ok(result.cachedInputCost > 0);
    assert.equal(result.cacheWriteCost, 0);
});

test("calculates caching with cache writes", () => {
    const result = calculateCombinedOptimization({
        workload,
        currentPricing,
        optimizedPricing,
        cacheOptions: {
            repeatedPrefixShare: 0.5,
            cacheWriteShare: 0.2
        },
        cachePricing: {
            cached_input_price_per_million: 0.1,
            cache_write_price_per_million: 0.8
        }
    });

    assert.ok(result.cachedInputCost > 0);
    assert.ok(result.cacheWriteCost > 0);
});

test("rejects missing cache-write price when writes are used", () => {
    assert.throws(
        () => calculateCombinedOptimization({
            workload,
            currentPricing,
            optimizedPricing,
            cacheOptions: {
                repeatedPrefixShare: 0.5,
                cacheWriteShare: 0.2
            },
            cachePricing: {
                cached_input_price_per_million: 0.1,
                cache_write_price_per_million: null
            }
        }),
        /Cache write price is unavailable/
    );
});

test("rejects caching without cached input pricing", () => {
    assert.throws(
        () => calculateCombinedOptimization({
            workload,
            currentPricing,
            optimizedPricing,
            cacheOptions: {
                repeatedPrefixShare: 0.5,
                cacheWriteShare: 0
            },
            cachePricing: {
                cached_input_price_per_million: null
            }
        }),
        /Cached input pricing is unavailable/
    );
});

test("rejects negative request counts", () => {
    assert.throws(
        () => calculateCombinedOptimization({
            workload: {
                ...workload,
                requestsPerMonth: -1
            },
            currentPricing
        }),
        /non-negative integer/
    );
});

test("rejects missing batch pricing when batch optimization is enabled", () => {
    assert.throws(
        () => calculateCombinedOptimization({
            workload,
            currentPricing: {
                input_price_per_million: 1,
                output_price_per_million: 2
            },
            batchShare: 0.3
        }),
        /Batch pricing is unavailable/
    );
});

test("rejects cache writes when repeated prefix share is zero", () => {
    assert.throws(
        () => calculateCombinedOptimization({
            workload,
            currentPricing,
            cacheOptions: {
                repeatedPrefixShare: 0,
                cacheWriteShare: 0.5
            },
            cachePricing: {
                cached_input_price_per_million: 0.1,
                cache_write_price_per_million: 0.8
            }
        }),
        /Cache writes require a positive repeated prefix share/
    );
});
