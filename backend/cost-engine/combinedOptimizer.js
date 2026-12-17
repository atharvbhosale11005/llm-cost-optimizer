
const METERLINE_DISCOUNT_RATE = 0.20;

function round(value) {
    return Number(value.toFixed(6));
}

function validatePrice(value, name) {
    const price = Number(value);

    if (!Number.isFinite(price) || price < 0) {
        throw new Error(`${name} must be a valid non-negative number.`);
    }

    return price;
}

function calculateCombinedOptimization({
    workload,
    currentPricing,
    optimizedPricing = null,
    routedPricing = null,
    routingShare = 0,
    batchShare = 0,
    cacheOptions = null,
    cachePricing = null
}) {
    if (!workload || !currentPricing) {
        throw new Error("Workload and current pricing are required.");
    }

    const {
        requestsPerMonth,
        inputTokensPerRequest,
        outputTokensPerRequest
    } = workload;

    if (!Number.isInteger(requestsPerMonth) || requestsPerMonth < 0) {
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
        !Number.isFinite(routingShare) ||
        routingShare < 0 ||
        routingShare > 1
    ) {
        throw new Error("Routing share must be between 0 and 1.");
    }

    if (
        !Number.isFinite(batchShare) ||
        batchShare < 0 ||
        batchShare > 1
    ) {
        throw new Error("Batch share must be between 0 and 1.");
    }

    if (routingShare + batchShare > 1) {
        throw new Error(
            "Routing and batch shares cannot exceed 100% combined."
        );
    }

    if (routingShare > 0 && !routedPricing) {
        throw new Error("Routed model pricing is required.");
    }

    // Original model pricing.
    const currentInputPrice = validatePrice(
        currentPricing.input_price_per_million,
        "Current input price"
    );

    const currentOutputPrice = validatePrice(
        currentPricing.output_price_per_million,
        "Current output price"
    );

    // Selected optimized model pricing.
    const effectivePricing = optimizedPricing || currentPricing;

    const optimizedInputPrice = validatePrice(
        effectivePricing.input_price_per_million,
        "Optimized input price"
    );

    const optimizedOutputPrice = validatePrice(
        effectivePricing.output_price_per_million,
        "Optimized output price"
    );

    // Validate routed model pricing.
    const routedInputPrice = routingShare > 0
        ? validatePrice(
            routedPricing.input_price_per_million,
            "Routed input price"
        )
        : 0;

    const routedOutputPrice = routingShare > 0
        ? validatePrice(
            routedPricing.output_price_per_million,
            "Routed output price"
        )
        : 0;

        const currentModelCost = (inputTokensPerRequest / 1_000_000) * optimizedInputPrice + (outputTokensPerRequest / 1_000_000) * optimizedOutputPrice;
        
        const routedModelCost = (inputTokensPerRequest / 1_000_000) * routedInputPrice + (outputTokensPerRequest / 1_000_000) * routedOutputPrice;
        
        if (routingShare > 0 && routedModelCost >= currentModelCost) {
            throw new Error("The routed model must be cheaper for this workload.");
        }

    // Validate batch prices.
    if (
        batchShare > 0 &&
        (
            effectivePricing.batch_input_price_per_million == null ||
            effectivePricing.batch_output_price_per_million == null
        )
    ) {
        throw new Error("Batch pricing is unavailable.");
    }

    const batchInputPrice = batchShare > 0
        ? validatePrice(
            effectivePricing.batch_input_price_per_million,
            "Batch input price"
        )
        : 0;

    const batchOutputPrice = batchShare > 0
        ? validatePrice(
            effectivePricing.batch_output_price_per_million,
            "Batch output price"
        )
        : 0;

    const standardShare = 1 - routingShare - batchShare;

    const totalInputTokens =
        requestsPerMonth * inputTokensPerRequest;

    const totalOutputTokens =
        requestsPerMonth * outputTokensPerRequest;

    // 1. Original baseline: all requests use the original model.
    const baselineCost =
        (totalInputTokens / 1_000_000) * currentInputPrice +
        (totalOutputTokens / 1_000_000) * currentOutputPrice;

    // 2. Model downgrade: calculate cost using the selected model.
    const optimizedBaseCost =
        (totalInputTokens / 1_000_000) * optimizedInputPrice +
        (totalOutputTokens / 1_000_000) * optimizedOutputPrice;

    const modelDowngradeSavings =
        baselineCost - optimizedBaseCost;

    // 3. Routing optimization.
    const routedInputTokens = totalInputTokens * routingShare;
    const routedOutputTokens = totalOutputTokens * routingShare;

    const routedCost =
        (routedInputTokens / 1_000_000) * routedInputPrice +
        (routedOutputTokens / 1_000_000) * routedOutputPrice;

    const routingSavings =
        (routedInputTokens / 1_000_000) * optimizedInputPrice +
        (routedOutputTokens / 1_000_000) * optimizedOutputPrice -
        routedCost;

    // 4. Batch optimization.
    const batchInputTokens = totalInputTokens * batchShare;
    const batchOutputTokens = totalOutputTokens * batchShare;

    const batchCost =
        (batchInputTokens / 1_000_000) * batchInputPrice +
        (batchOutputTokens / 1_000_000) * batchOutputPrice;

    const batchSavings =
        (batchInputTokens / 1_000_000) * optimizedInputPrice +
        (batchOutputTokens / 1_000_000) * optimizedOutputPrice -
        batchCost;

    // 5. Remaining traffic uses the optimized model.
    const standardInputTokens = totalInputTokens * standardShare;
    const standardOutputTokens = totalOutputTokens * standardShare;

    let standardInputCost =
        (standardInputTokens / 1_000_000) * optimizedInputPrice;

    let cachingSavings = 0;
    let cacheWriteCost = 0;
    let cachedInputCost = 0;
    let normalInputCost = standardInputCost;

    // 6. Prompt caching applies only to standard traffic.
    if (cacheOptions !== null) {
        if (!cachePricing) {
            throw new Error(
                "Cache pricing is required when caching is enabled."
            );
        }

        const {
            repeatedPrefixShare,
            cacheWriteShare
        } = cacheOptions;

        if (
            !Number.isFinite(repeatedPrefixShare) ||
            repeatedPrefixShare < 0 ||
            repeatedPrefixShare > 1
        ) {
            throw new Error(
                "Repeated prefix share must be between 0 and 1."
            );
        }

        if (
            !Number.isFinite(cacheWriteShare) ||
            cacheWriteShare < 0 ||
            cacheWriteShare > 1
        ) {
            throw new Error(
                "Cache write share must be between 0 and 1."
            );
        }

        if (cachePricing.cached_input_price_per_million == null) {
            throw new Error("Cached input pricing is unavailable.");
        }

        const cachedPrice = validatePrice(
            cachePricing.cached_input_price_per_million,
            "Cached input price"
        );

        const writePrice = cacheWriteShare > 0
            ? validatePrice(
                cachePricing.cache_write_price_per_million,
                "Cache write price"
            )
            : 0;

        const repeatedTokens =
            standardInputTokens * repeatedPrefixShare;

        const writeTokens = repeatedTokens * cacheWriteShare;

        const hitTokens = repeatedTokens - writeTokens;

        const uncachedTokens =
            standardInputTokens - repeatedTokens;

        normalInputCost =
            (uncachedTokens / 1_000_000) * optimizedInputPrice;

        cachedInputCost =
            (hitTokens / 1_000_000) * cachedPrice;

        cacheWriteCost =
            (writeTokens / 1_000_000) * writePrice;

        const optimizedInputCost =
            normalInputCost +
            cachedInputCost +
            cacheWriteCost;

        cachingSavings =
            standardInputCost - optimizedInputCost;

        standardInputCost = optimizedInputCost;
    }

    const standardOutputCost =
        (standardOutputTokens / 1_000_000) * optimizedOutputPrice;

    const standardCost =
        standardInputCost + standardOutputCost;

    // 7. Combine all optimization costs.
    const preDiscountCost =
        routedCost +
        batchCost +
        standardCost;

    // 8. Apply Meterline's discount exactly once.
    const meterlineDiscount =
        preDiscountCost * METERLINE_DISCOUNT_RATE;

    const optimizedMonthlyCost =
        preDiscountCost - meterlineDiscount;

    // Final savings are always compared against the original baseline.
    const totalMonthlySavings =
        baselineCost - optimizedMonthlyCost;

    return {
        baselineMonthlyCost: round(baselineCost),

        optimizedBaseCost: round(optimizedBaseCost),

        modelDowngradeSavings: round(modelDowngradeSavings),

        routedCost: round(routedCost),
        routingSavings: round(routingSavings),

        batchCost: round(batchCost),
        batchSavings: round(batchSavings),

        standardCost: round(standardCost),

        cachingSavings: round(cachingSavings),

        normalInputCost: round(normalInputCost),
        cachedInputCost: round(cachedInputCost),
        cacheWriteCost: round(cacheWriteCost),

        preDiscountCost: round(preDiscountCost),

        meterlineDiscountRate: METERLINE_DISCOUNT_RATE,
        meterlineDiscount: round(meterlineDiscount),

        optimizedMonthlyCost: round(optimizedMonthlyCost),

        totalMonthlySavings: round(totalMonthlySavings),

        annualSavings: round(totalMonthlySavings * 12),

        savingsPercentage: baselineCost === 0
            ? 0
            : round(
                (totalMonthlySavings / baselineCost) * 100
            ),

        trafficAllocation: {
            routedShare: routingShare,
            batchShare,
            standardShare
        }
    };
}

module.exports = {
    calculateCombinedOptimization
};
