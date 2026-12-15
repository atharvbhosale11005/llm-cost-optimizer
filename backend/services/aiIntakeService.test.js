
const test = require("node:test");
const assert = require("node:assert/strict");

const {
    validateParsedResult
} = require("./aiIntakeService");

function createValidWorkload(overrides = {}) {
    return {
        name: "Customer Support Chatbot",
        providerName: null,
        modelName: null,
        requestsPerMonth: 10000,
        inputTokensPerRequest: 1000,
        outputTokensPerRequest: 500,
        taskType: "chat",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0,
        batchShare: 0,
        inferredFields: ["repeatedPrefixShare", "batchShare"],
        missingFields: ["providerName", "modelName"],
        ...overrides
    };
}

test("AI validation accepts a valid workload", () => {
    const result = validateParsedResult({
        workloads: [createValidWorkload()]
    });

    assert.equal(result.workloads.length, 1);
    assert.equal(result.workloads[0].taskType, "chat");
});

test("AI validation rejects an empty workload list", () => {
    assert.throws(
        () => validateParsedResult({ workloads: [] }),
        /Invalid AI workload response structure/
    );
});

test("AI validation rejects negative token counts", () => {
    assert.throws(
        () => validateParsedResult({
            workloads: [
                createValidWorkload({
                    inputTokensPerRequest: -100
                })
            ]
        }),
        /Invalid inputTokensPerRequest/
    );
});

test("AI validation rejects non-integer request counts", () => {
    assert.throws(
        () => validateParsedResult({
            workloads: [
                createValidWorkload({
                    requestsPerMonth: 1000.5
                })
            ]
        }),
        /Requests per month must be an integer/
    );
});

test("AI validation rejects unsupported task types", () => {
    assert.throws(
        () => validateParsedResult({
            workloads: [
                createValidWorkload({
                    taskType: "unsupported_task"
                })
            ]
        }),
        /Unsupported task type/
    );
});

test("AI validation rejects percentages above 100 percent", () => {
    assert.throws(
        () => validateParsedResult({
            workloads: [
                createValidWorkload({
                    batchShare: 1.5
                })
            ]
        }),
        /Invalid batchShare/
    );
});

test("AI validation rejects invalid inferred field names", () => {
    assert.throws(
        () => validateParsedResult({
            workloads: [
                createValidWorkload({
                    inferredFields: ["unknownField"]
                })
            ]
        }),
        /Invalid field reference/
    );
});
