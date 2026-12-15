
const test = require("node:test");
const assert = require("node:assert/strict");

const {
    calculateCombinedOptimization
} = require("./combinedOptimizer");

const workload = {
    requestsPerMonth: 100000,
    inputTokensPerRequest: 1000,
    outputTokensPerRequest: 500
};

const currentPricing = {
    input_price_per_million: 10,
    output_price_per_million: 20,
    batch_input_price_per_million: 5,
    batch_output_price_per_million: 10,
    cached_input_price_per_million: 1,
    cache_write_price_per_million: 12
};

const routedPricing = {
    input_price_per_million: 2,
    output_price_per_million: 5
};

test("combines routing, batch, caching and Meterline discount", () => {
    const result = calculateCombinedOptimization({
        workload,
        currentPricing,
        routedPricing,
        routingShare: 0.2,
        batchShare: 0.3,
        cacheOptions: {
            repeatedPrefixShare: 0.5,
            cacheWriteShare: 0.2
        },
        cachePricing: currentPricing
    });

    assert.equal(result.trafficAllocation.routedShare, 0.2);
    assert.equal(result.trafficAllocation.batchShare, 0.3);
    assert.equal(result.trafficAllocation.standardShare, 0.5);

    assert.ok(result.routingSavings > 0);
    assert.ok(result.batchSavings > 0);
    assert.ok(result.cachingSavings > 0);
    assert.ok(result.meterlineDiscount > 0);

    assert.equal(
        result.totalMonthlySavings,
        Number((
            result.baselineMonthlyCost -
            result.optimizedMonthlyCost
        ).toFixed(6))
    );
});

test("does not double-count traffic allocations", () => {
    const result = calculateCombinedOptimization({
        workload,
        currentPricing,
        routedPricing,
        routingShare: 0.4,
        batchShare: 0.3
    });

    assert.equal(result.trafficAllocation.standardShare, 0.3);

    assert.equal(
        result.routedCost +
        result.batchCost +
        result.standardCost,
        result.preDiscountCost
    );
});

test("rejects combined routing and batch shares above 100%", () => {
    assert.throws(
        () => calculateCombinedOptimization({
            workload,
            currentPricing,
            routedPricing,
            routingShare: 0.7,
            batchShare: 0.5
        }),
        /cannot exceed 100%/
    );
});

test("rejects routing without alternative pricing", () => {
    assert.throws(
        () => calculateCombinedOptimization({
            workload,
            currentPricing,
            routingShare: 0.2
        }),
        /Routed model pricing is required/
    );
});

test("rejects batch optimization when batch prices are missing", () => {
    assert.throws(
        () => calculateCombinedOptimization({
            workload,
            currentPricing: {
                input_price_per_million: 10,
                output_price_per_million: 20
            },
            batchShare: 0.2
        }),
        /Batch pricing is unavailable/
    );
});

test("calculates standard cost when no optimization is selected", () => {
    const result = calculateCombinedOptimization({
        workload,
        currentPricing,
        routingShare: 0,
        batchShare: 0
    });

    assert.equal(result.routingSavings, 0);
    assert.equal(result.batchSavings, 0);
    assert.equal(result.cachingSavings, 0);
    assert.equal(result.baselineMonthlyCost, 2000);
    assert.equal(result.optimizedMonthlyCost, 1600);
});

test("rejects invalid cache share", () => {
    assert.throws(
        () => calculateCombinedOptimization({
            workload,
            currentPricing,
            cacheOptions: {
                repeatedPrefixShare: 1.5,
                cacheWriteShare: 0.2
            },
            cachePricing: currentPricing
        }),
        /Repeated prefix share/
    );
});

test("rejects a more expensive routed model", () => {
    assert.throws(
        () => calculateCombinedOptimization({
            workload,
            currentPricing,
            routedPricing: {
                input_price_per_million: 15,
                output_price_per_million: 25
            },
            routingShare: 0.2
        }),
        /must be cheaper/
    );
});
