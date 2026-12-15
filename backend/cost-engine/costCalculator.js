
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


function calculateBatchCost(workload, pricing, batchOptions = {}) {
    if (!workload || !pricing || !batchOptions) {
        throw new Error("Workload, pricing and batch options are required.");
    }

    const {
        requestsPerMonth,
        inputTokensPerRequest,
        outputTokensPerRequest
    } = workload;

    const { batchEligibleShare } = batchOptions;

    const inputPrice = Number(pricing.input_price_per_million);
    const outputPrice = Number(pricing.output_price_per_million);

    const batchInputPrice =
        pricing.batch_input_price_per_million === null
            ? null
            : Number(pricing.batch_input_price_per_million);

    const batchOutputPrice =
        pricing.batch_output_price_per_million === null
            ? null
            : Number(pricing.batch_output_price_per_million);

    if (
        !Number.isInteger(requestsPerMonth) ||
        requestsPerMonth < 0
    ) {
        throw new Error("Requests per month must be a non-negative integer.");
    }

    if (
        !Number.isFinite(inputTokensPerRequest) ||
        inputTokensPerRequest < 0 ||
        !Number.isFinite(outputTokensPerRequest) ||
        outputTokensPerRequest < 0
    ) {
        throw new Error("Token counts must be non-negative numbers.");
    }

    if (
        !Number.isFinite(batchEligibleShare) ||
        batchEligibleShare < 0 ||
        batchEligibleShare > 1
    ) {
        throw new Error("Batch eligible share must be between 0 and 1.");
    }

    if (
        !Number.isFinite(inputPrice) ||
        inputPrice < 0 ||
        !Number.isFinite(outputPrice) ||
        outputPrice < 0
    ) {
        throw new Error("Standard prices must be valid non-negative numbers.");
    }

    if (
        batchEligibleShare > 0 &&
        (
            batchInputPrice === null ||
            batchOutputPrice === null ||
            !Number.isFinite(batchInputPrice) ||
            !Number.isFinite(batchOutputPrice) ||
            batchInputPrice < 0 ||
            batchOutputPrice < 0
        )
    ) {
        throw new Error("Valid batch prices are unavailable.");
    }

    const totalInputTokens =
        requestsPerMonth * inputTokensPerRequest;

    const totalOutputTokens =
        requestsPerMonth * outputTokensPerRequest;

    const batchInputTokens =
        totalInputTokens * batchEligibleShare;

    const batchOutputTokens =
        totalOutputTokens * batchEligibleShare;

    const standardInputTokens =
        totalInputTokens - batchInputTokens;

    const standardOutputTokens =
        totalOutputTokens - batchOutputTokens;

    const standardCost =
        (standardInputTokens / 1_000_000) * inputPrice +
        (standardOutputTokens / 1_000_000) * outputPrice;

    const batchCost =
        batchEligibleShare === 0
            ? 0
            : (batchInputTokens / 1_000_000) * batchInputPrice +
              (batchOutputTokens / 1_000_000) * batchOutputPrice;

    const totalCost = standardCost + batchCost;

    const originalCost =
        (totalInputTokens / 1_000_000) * inputPrice +
        (totalOutputTokens / 1_000_000) * outputPrice;

    return {
        totalInputTokens,
        totalOutputTokens,
        batchInputTokens,
        batchOutputTokens,
        standardCost: Number(standardCost.toFixed(6)),
        batchCost: Number(batchCost.toFixed(6)),
        totalCost: Number(totalCost.toFixed(6)),
        savings: Number((originalCost - totalCost).toFixed(6))
    };
}


module.exports = {
    calculateWorkloadCost,
    calculateModelWorkloadCost,
    calculateCachingCost,
    calculateBatchCost
};