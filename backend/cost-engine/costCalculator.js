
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


function calculateCachingCost(workload, pricing, cacheOptions = {}) {
    if (!workload || !pricing || !cacheOptions) {
        throw new Error("Workload, pricing and cache options are required.");
    }

    const {
        requestsPerMonth,
        inputTokensPerRequest
    } = workload;

    const {
        repeatedPrefixShare,
        cacheWriteShare
    } = cacheOptions;

    const inputPrice = Number(pricing.input_price_per_million);

    if (pricing.cached_input_price_per_million === null || pricing.cached_input_price_per_million === undefined) {
        throw new Error("Cached input price is unavailable.");
    }
    
    const cachedInputPrice = Number(
        pricing.cached_input_price_per_million
    );

    const cacheWritePrice =
        pricing.cache_write_price_per_million === null
            ? null
            : Number(pricing.cache_write_price_per_million);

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
        !Number.isFinite(repeatedPrefixShare) ||
        repeatedPrefixShare < 0 ||
        repeatedPrefixShare > 1
    ) {
        throw new Error("Repeated prefix share must be between 0 and 1.");
    }

    if (
        !Number.isFinite(cacheWriteShare) ||
        cacheWriteShare < 0 ||
        cacheWriteShare > 1
    ) {
        throw new Error("Cache write share must be between 0 and 1.");
    }

    if (!Number.isFinite(inputPrice) || inputPrice < 0) {
        throw new Error("Invalid input price.");
    }

    if (!Number.isFinite(cachedInputPrice) || cachedInputPrice < 0) {
        throw new Error("Invalid cached input price.");
    }

    if (
        cacheWritePrice !== null &&
        (!Number.isFinite(cacheWritePrice) || cacheWritePrice < 0)
    ) {
        throw new Error("Invalid cache write price.");
    }

    if (cacheWriteShare > 0 && cacheWritePrice === null) {
        throw new Error("Cache write price is unavailable.");
    }

    const totalInputTokens =
        requestsPerMonth * inputTokensPerRequest;

    const repeatedTokens =
        totalInputTokens * repeatedPrefixShare;

    const cacheWriteTokens =
        repeatedTokens * cacheWriteShare;

    const cachedTokens =
        repeatedTokens - cacheWriteTokens;

    const normalTokens =
        totalInputTokens - repeatedTokens;

    const normalInputCost =
        (normalTokens / 1_000_000) * inputPrice;

    const cachedInputCost =
        (cachedTokens / 1_000_000) * cachedInputPrice;

    const cacheWriteCost =
        cacheWritePrice === null
            ? 0
            : (cacheWriteTokens / 1_000_000) * cacheWritePrice;

    const totalInputCost =
        normalInputCost + cachedInputCost + cacheWriteCost;

    return {
        totalInputTokens,
        normalTokens,
        cachedTokens,
        cacheWriteTokens,
        normalInputCost: Number(normalInputCost.toFixed(6)),
        cachedInputCost: Number(cachedInputCost.toFixed(6)),
        cacheWriteCost: Number(cacheWriteCost.toFixed(6)),
        totalInputCost: Number(totalInputCost.toFixed(6))
    };
}

module.exports = {
    calculateWorkloadCost,
    calculateModelWorkloadCost,
    calculateCachingCost
};