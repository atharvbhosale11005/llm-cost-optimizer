
const { getModelPricing } = require("./pricingService");

function roundCost(value) {
    return Number(value.toFixed(6));
}

function validateWorkload(workload, options = {}) {
    if (
        !workload ||
        typeof workload !== "object" ||
        Array.isArray(workload)
    ) {
        throw new Error("A valid workload object is required.");
    }

    const {
        requestsPerMonth,
        inputTokensPerRequest
    } = workload;

    const requireOutputTokens =
        options.requireOutputTokens !== false;

    let outputTokensPerRequest =
        workload.outputTokensPerRequest;

    if (
        !Number.isInteger(requestsPerMonth) ||
        requestsPerMonth < 0
    ) {
        throw new Error(
            "Requests per month must be a non-negative integer."
        );
    }

    if (
        !Number.isFinite(inputTokensPerRequest) ||
        inputTokensPerRequest < 0
    ) {
        throw new Error(
            "Input tokens must be a non-negative number."
        );
    }

    if (
        outputTokensPerRequest === undefined &&
        !requireOutputTokens
    ) {
        outputTokensPerRequest = 0;
    }

    if (
        requireOutputTokens ||
        outputTokensPerRequest !== undefined
    ) {
        if (
            !Number.isFinite(outputTokensPerRequest) ||
            outputTokensPerRequest < 0
        ) {
            throw new Error(
                "Output tokens must be a non-negative number."
            );
        }
    }

    return {
        requestsPerMonth,
        inputTokensPerRequest,
        outputTokensPerRequest
    };
}

function validatePrice(value, name) {
    if (value === null || value === undefined) {
        throw new Error(`${name} is unavailable.`);
    }

    const price = Number(value);

    if (!Number.isFinite(price) || price < 0) {
        throw new Error(
            `${name} must be a valid non-negative number.`
        );
    }

    return price;
}

function validateShare(value, name) {
    if (
        !Number.isFinite(value) ||
        value < 0 ||
        value > 1
    ) {
        throw new Error(
            `${name} must be between 0 and 1.`
        );
    }

    return value;
}

// Calculates the original standard model cost.
// This is also used for fair candidate model comparisons.
function calculateWorkloadCost(workload, pricing) {
    if (!pricing) {
        throw new Error("Pricing is required.");
    }

    const {
        requestsPerMonth,
        inputTokensPerRequest,
        outputTokensPerRequest
    } = validateWorkload(workload);

    const inputPrice = validatePrice(
        pricing.input_price_per_million,
        "Input price"
    );

    const outputPrice = validatePrice(
        pricing.output_price_per_million,
        "Output price"
    );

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
        inputCost: roundCost(inputCost),
        outputCost: roundCost(outputCost),
        totalMonthlyCost: roundCost(inputCost + outputCost)
    };
}

async function calculateModelWorkloadCost(
    modelId,
    workload,
    pricingOptions = {}
) {
    if (!modelId) {
        throw new Error("Model ID is required.");
    }

    const pricing = await getModelPricing(
        modelId,
        pricingOptions
    );

    return calculateWorkloadCost(workload, pricing);
}

function calculateCachingCost(
    workload,
    pricing,
    cacheOptions = {}
) {
    if (!pricing) {
        throw new Error("Pricing is required.");
    }

    const {
        requestsPerMonth,
        inputTokensPerRequest
    } = validateWorkload(workload, {
        requireOutputTokens: false
    });

    if (
        !cacheOptions ||
        typeof cacheOptions !== "object" ||
        Array.isArray(cacheOptions)
    ) {
        throw new Error("Cache options must be a valid object.");
    }

    const {
        repeatedPrefixShare,
        cacheWriteShare
    } = cacheOptions;

    validateShare(
        repeatedPrefixShare,
        "Repeated prefix share"
    );

    validateShare(
        cacheWriteShare,
        "Cache write share"
    );

    const inputPrice = validatePrice(
        pricing.input_price_per_million,
        "Input price"
    );

    const cachedInputPrice = validatePrice(
        pricing.cached_input_price_per_million,
        "Cached input price"
    );

    const cacheWritePrice = cacheWriteShare > 0
        ? validatePrice(
            pricing.cache_write_price_per_million,
            "Cache write price"
        )
        : 0;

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
        (cacheWriteTokens / 1_000_000) * cacheWritePrice;

    const totalInputCost =
        normalInputCost +
        cachedInputCost +
        cacheWriteCost;

    const originalInputCost =
        (totalInputTokens / 1_000_000) * inputPrice;

    return {
        totalInputTokens,
        normalTokens,
        cachedTokens,
        cacheWriteTokens,

        normalInputCost: roundCost(normalInputCost),
        cachedInputCost: roundCost(cachedInputCost),
        cacheWriteCost: roundCost(cacheWriteCost),

        totalInputCost: roundCost(totalInputCost),

        cachingSavings: roundCost(
            originalInputCost - totalInputCost
        )
    };
}

function calculateBatchCost(
    workload,
    pricing,
    batchOptions = {}
) {
    if (!pricing) {
        throw new Error("Pricing is required.");
    }

    const {
        requestsPerMonth,
        inputTokensPerRequest,
        outputTokensPerRequest
    } = validateWorkload(workload);

    if (
        !batchOptions ||
        typeof batchOptions !== "object" ||
        Array.isArray(batchOptions)
    ) {
        throw new Error("Batch options must be a valid object.");
    }

    const {
        batchEligibleShare
    } = batchOptions;

    validateShare(
        batchEligibleShare,
        "Batch eligible share"
    );

    const inputPrice = validatePrice(
        pricing.input_price_per_million,
        "Input price"
    );

    const outputPrice = validatePrice(
        pricing.output_price_per_million,
        "Output price"
    );

    let batchInputPrice = 0;
    let batchOutputPrice = 0;

    if (batchEligibleShare > 0) {
    if (
        pricing.batch_input_price_per_million === null ||
        pricing.batch_input_price_per_million === undefined ||
        pricing.batch_output_price_per_million === null ||
        pricing.batch_output_price_per_million === undefined
    ) {
        throw new Error("Valid batch prices are unavailable.");
    }

    batchInputPrice = validatePrice(
        pricing.batch_input_price_per_million,
        "Batch input price"
    );

    batchOutputPrice = validatePrice(
        pricing.batch_output_price_per_million,
        "Batch output price"
    );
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
        (batchInputTokens / 1_000_000) * batchInputPrice +
        (batchOutputTokens / 1_000_000) * batchOutputPrice;

    const totalCost =
        standardCost + batchCost;

    const originalCost =
        (totalInputTokens / 1_000_000) * inputPrice +
        (totalOutputTokens / 1_000_000) * outputPrice;

    return {
        totalInputTokens,
        totalOutputTokens,

        batchInputTokens,
        batchOutputTokens,

        standardInputTokens,
        standardOutputTokens,

        standardCost: roundCost(standardCost),
        batchCost: roundCost(batchCost),

        totalCost: roundCost(totalCost),

        savings: roundCost(originalCost - totalCost)
    };
}

module.exports = {
    calculateWorkloadCost,
    calculateModelWorkloadCost,
    calculateCachingCost,
    calculateBatchCost
};
