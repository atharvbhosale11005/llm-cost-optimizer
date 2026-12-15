
const test = require("node:test");
const assert = require("node:assert/strict");

const {
    calculateRoutingCost
} = require("./routingOptimizer");

test("calculates savings when 40% of requests use cheaper model", () => {
    const result = calculateRoutingCost({
        currentModelCost: 1000,
        cheaperModelCost: 400,
        eligibleRequestShare: 0.4
    });

    assert.equal(result.currentModelShare, 0.6);
    assert.equal(result.cheaperModelShare, 0.4);
    assert.equal(result.currentRouteCost, 600);
    assert.equal(result.cheaperRouteCost, 160);
    assert.equal(result.optimizedMonthlyCost, 760);
    assert.equal(result.monthlySavings, 240);
    assert.equal(result.savingsPercentage, 24);
});

test("returns original cost when no requests are routed", () => {
    const result = calculateRoutingCost({
        currentModelCost: 1000,
        cheaperModelCost: 400,
        eligibleRequestShare: 0
    });

    assert.equal(result.optimizedMonthlyCost, 1000);
    assert.equal(result.monthlySavings, 0);
});

test("routes all eligible requests when share is 100%", () => {
    const result = calculateRoutingCost({
        currentModelCost: 1000,
        cheaperModelCost: 400,
        eligibleRequestShare: 1
    });

    assert.equal(result.optimizedMonthlyCost, 400);
    assert.equal(result.monthlySavings, 600);
});

test("rejects a more expensive alternative", () => {
    assert.throws(
        () => calculateRoutingCost({
            currentModelCost: 100,
            cheaperModelCost: 150,
            eligibleRequestShare: 0.5
        }),
        /must be cheaper/
    );
});

test("rejects routing shares outside 0 to 1", () => {
    assert.throws(
        () => calculateRoutingCost({
            currentModelCost: 100,
            cheaperModelCost: 50,
            eligibleRequestShare: 1.5
        }),
        /between 0 and 1/
    );
});

test("rejects negative costs", () => {
    assert.throws(
        () => calculateRoutingCost({
            currentModelCost: -100,
            cheaperModelCost: 50,
            eligibleRequestShare: 0.5
        }),
        /non-negative/
    );
});
