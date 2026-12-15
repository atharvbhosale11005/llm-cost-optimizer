
const {
    getModelPricing
} = require("./cost-engine/pricingService");

const {
    calculateBatchCost
} = require("./cost-engine/costCalculator");

async function testBatchCost() {
    try {
        const modelId = "d99e3030-4619-4060-bcf4-300bb653e302";

        const pricing = await getModelPricing(modelId, {
            pricingTier: "standard",
            cacheDurationMinutes: 5,
            date: "2026-12-15"
        });

        const workload = {
            requestsPerMonth: 100000,
            inputTokensPerRequest: 1000,
            outputTokensPerRequest: 500
        };

        const result = calculateBatchCost(
            workload,
            pricing,
            {
                batchEligibleShare: 0.5
            }
        );

        console.log("Batch cost calculation successful:");
        console.log(result);

    } catch (error) {
        console.error("Batch calculation failed:", error.message);
    }

    process.exit(0);
}

testBatchCost();
