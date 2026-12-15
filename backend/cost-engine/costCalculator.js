
function calculateWorkloadCost(workload, pricing) {
    if (!workload || !pricing) {
        throw new Error("Workload and pricing are required.");
    }

    const {
        requestsPerMonth,
        inputTokensPerRequest,
        outputTokensPerRequest
    } = workload;

    const inputPrice = Number(pricing.input_price_per_million);
    const outputPrice = Number(pricing.output_price_per_million);

    if (
        !Number.isInteger(requestsPerMonth) ||
        requestsPerMonth < 0
    ) {
        throw new Error("Requests per month must be a non-negative integer.");
    }

    if (
        !Number.isFinite(inputTokensPerRequest) ||
        inputTokensPerRequest < 0
    ) {
        throw new Error("Input tokens must be a non-negative number.");
    }

    if (
        !Number.isFinite(outputTokensPerRequest) ||
        outputTokensPerRequest < 0
    ) {
        throw new Error("Output tokens must be a non-negative number.");
    }

    if (!Number.isFinite(inputPrice) || inputPrice < 0) {
        throw new Error("Input price must be a valid non-negative number.");
    }

    if (!Number.isFinite(outputPrice) || outputPrice < 0) {
        throw new Error("Output price must be a valid non-negative number.");
    }

    const totalInputTokens =
        requestsPerMonth * inputTokensPerRequest;

    const totalOutputTokens =
        requestsPerMonth * outputTokensPerRequest;

    const inputCost =
        (totalInputTokens / 1_000_000) * inputPrice;

    const outputCost =
        (totalOutputTokens / 1_000_000) * outputPrice;

    return {
        totalInputTokens,
        totalOutputTokens,
        inputCost: Number(inputCost.toFixed(6)),
        outputCost: Number(outputCost.toFixed(6)),
        totalMonthlyCost: Number(
            (inputCost + outputCost).toFixed(6)
        )
    };
}



const { getModelPricing } = require("./pricingService");

async function calculateModelWorkloadCost(
    modelId,
    workload,
    pricingOptions = {}
) {
    const pricing = await getModelPricing(
        modelId,
        pricingOptions
    );

    return calculateWorkloadCost(workload, pricing);
}


module.exports = {
    calculateWorkloadCost,
    calculateModelWorkloadCost
};
