
const {
    getModelPricing
} = require("./cost-engine/pricingService");

const {
    calculateCachingCost
} = require("./cost-engine/costCalculator");

async function testCachingCost() {
    try {
        const modelId = "d99e3030-4619-4060-bcf4-300bb653e302";

        const pricing = await getModelPricing(modelId, {
            pricingTier: "standard",
            cacheDurationMinutes: 5,
            date: "2026-12-15"
        });

        const workload = {
            requestsPerMonth: 100000,
            inputTokensPerRequest: 1000
        };

        const cacheOptions = {
            repeatedPrefixShare: 0.5,
            cacheWriteShare: 0.1
        };

        const result = calculateCachingCost(
            workload,
            pricing,
            cacheOptions
        );

        console.log("Caching cost calculation successful:");
        console.log(result);

    } catch (error) {
        console.error("Caching calculation failed:", error.message);
    }

    process.exit(0);
}

testCachingCost();
