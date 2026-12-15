
const test = require("node:test");
const assert = require("node:assert/strict");

const {
    calculateMeterlineDiscount
} = require("./meterlineDiscount");

test("applies the 20% Meterline discount", () => {
    const result = calculateMeterlineDiscount(1000);

    assert.equal(result.originalMonthlyCost, 1000);
    assert.equal(result.discountRate, 0.20);
    assert.equal(result.monthlyDiscount, 200);
    assert.equal(result.committedMonthlyCost, 800);
    assert.equal(result.annualSavings, 2400);
});

test("calculates discount for decimal monthly cost", () => {
    const result = calculateMeterlineDiscount(123.45);

    assert.equal(result.monthlyDiscount, 24.69);
    assert.equal(result.committedMonthlyCost, 98.76);
});

test("handles zero monthly cost", () => {
    const result = calculateMeterlineDiscount(0);

    assert.equal(result.monthlyDiscount, 0);
    assert.equal(result.committedMonthlyCost, 0);
    assert.equal(result.annualSavings, 0);
});

test("rejects negative monthly cost", () => {
    assert.throws(
        () => calculateMeterlineDiscount(-100),
        /non-negative/
    );
});

test("rejects non-numeric monthly cost", () => {
    assert.throws(
        () => calculateMeterlineDiscount("100"),
        /non-negative/
    );
});

test("rejects undefined monthly cost", () => {
    assert.throws(
        () => calculateMeterlineDiscount(undefined),
        /non-negative/
    );
});
