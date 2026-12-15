
const {
    calculateModelWorkloadCost
} = require("./cost-engine/costCalculator");

async function testIntegratedCostCalculation() {
    try {
        const modelId = "d99e3030-4619-4060-bcf4-300bb653e302";

        const workload = {
            requestsPerMonth: 100000,
            inputTokensPerRequest: 1000,
            outputTokensPerRequest: 500
        };

        const result = await calculateModelWorkloadCost(
            modelId,
            workload,
            {
                pricingTier: "standard",
                cacheDurationMinutes: 5,
                date: "2026-12-15"
            }
        );

        console.log("Integrated cost calculation successful:");
        console.log(result);

    } catch (error) {
        console.error("Calculation failed:", error.message);
    }

    process.exit(0);
}

testIntegratedCostCalculation();
