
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

function validateShare(value, name) {
    if (
        !Number.isFinite(value) ||
        value < 0 ||
        value > 1
    ) {
        throw new Error(`${name} must be between 0 and 1.`);
    }

    return value;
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

    // 1. Validate workload inputs.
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
        inputTokensPerRequest < 0 ||
        !Number.isFinite(outputTokensPerRequest) ||
        outputTokensPerRequest < 0
    ) {
        throw new Error(
            "Token counts must be non-negative numbers."
        );
    }

    // 2. Validate mutually exclusive traffic allocations.
    validateShare(routingShare, "Routing share");
    validateShare(batchShare, "Batch share");

    if (routingShare + batchShare > 1) {
        throw new Error(
            "Routing and batch shares cannot exceed 100% combined."
        );
    }

    if (routingShare > 0 && !routedPricing) {
        throw new Error("Routed model pricing is required.");
    }

    // 3. Validate original model pricing.
    const currentInputPrice = validatePrice(
        currentPricing.input_price_per_million,
        "Current input price"
    );

    const currentOutputPrice = validatePrice(
        currentPricing.output_price_per_million,
        "Current output price"
    );

    // 4. Select the optimized base model.
    const effectivePricing = optimizedPricing || currentPricing;

    const optimizedInputPrice = validatePrice(
        effectivePricing.input_price_per_million,
        "Optimized input price"
    );

    const optimizedOutputPrice = validatePrice(
        effectivePricing.output_price_per_million,
        "Optimized output price"
    );

    // 5. Validate routed model pricing.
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

    const optimizedModelCostPerRequest =
        (inputTokensPerRequest / 1_000_000) *
            optimizedInputPrice +
        (outputTokensPerRequest / 1_000_000) *
            optimizedOutputPrice;

    const routedModelCostPerRequest =
        (inputTokensPerRequest / 1_000_000) *
            routedInputPrice +
        (outputTokensPerRequest / 1_000_000) *
            routedOutputPrice;

    if (
        routingShare > 0 &&
        routedModelCostPerRequest >= optimizedModelCostPerRequest
    ) {
        throw new Error(
            "The routed model must be cheaper than the optimized base model."
        );
    }

    // 6. Validate batch pricing.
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

    // Traffic segments are mutually exclusive.
    const standardShare = 1 - routingShare - batchShare;

    // 7. Calculate monthly token volumes.
    const totalInputTokens =
        requestsPerMonth * inputTokensPerRequest;

    const totalOutputTokens =
        requestsPerMonth * outputTokensPerRequest;

    // 8. Calculate original baseline cost.
    const baselineCost =
        (totalInputTokens / 1_000_000) * currentInputPrice +
        (totalOutputTokens / 1_000_000) * currentOutputPrice;

    // 9. Model downgrade applies to the base model across all traffic.
    // Routing and batch savings are measured incrementally against
    // this optimized base model, avoiding double-counting.
    const optimizedBaseCost =
        (totalInputTokens / 1_000_000) * optimizedInputPrice +
        (totalOutputTokens / 1_000_000) * optimizedOutputPrice;

    const modelDowngradeSavings =
        baselineCost - optimizedBaseCost;

    // 10. Routing applies only to its allocated traffic share.
    const routedInputTokens =
        totalInputTokens * routingShare;

    const routedOutputTokens =
        totalOutputTokens * routingShare;

    const routedCost =
        (routedInputTokens / 1_000_000) * routedInputPrice +
        (routedOutputTokens / 1_000_000) * routedOutputPrice;

    const routingBaselineCost =
        (routedInputTokens / 1_000_000) * optimizedInputPrice +
        (routedOutputTokens / 1_000_000) * optimizedOutputPrice;

    const routingSavings =
        routingBaselineCost - routedCost;

    // 11. Batch applies only to its separate allocated traffic share.
    const batchInputTokens =
        totalInputTokens * batchShare;

    const batchOutputTokens =
        totalOutputTokens * batchShare;

    const batchCost =
        (batchInputTokens / 1_000_000) * batchInputPrice +
        (batchOutputTokens / 1_000_000) * batchOutputPrice;

    const batchBaselineCost =
        (batchInputTokens / 1_000_000) * optimizedInputPrice +
        (batchOutputTokens / 1_000_000) * optimizedOutputPrice;

    const batchSavings =
        batchBaselineCost - batchCost;

    // 12. Remaining standard traffic uses the optimized base model.
    const standardInputTokens =
        totalInputTokens * standardShare;

    const standardOutputTokens =
        totalOutputTokens * standardShare;

    let normalInputCost =
        (standardInputTokens / 1_000_000) * optimizedInputPrice;

    let cachedInputCost = 0;
    let cacheWriteCost = 0;
    let cachingSavings = 0;

    // 13. Prompt caching applies only to standard traffic.
    // It never overlaps with routing or batch traffic.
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

        validateShare(
            repeatedPrefixShare,
            "Repeated prefix share"
        );

        validateShare(
            cacheWriteShare,
            "Cache write share"
        );

        if (
            cachePricing.cached_input_price_per_million == null
        ) {
            throw new Error(
                "Cached input pricing is unavailable."
            );
        }

        const cachedInputPrice = validatePrice(
            cachePricing.cached_input_price_per_million,
            "Cached input price"
        );

        const cacheWritePrice = cacheWriteShare > 0
            ? validatePrice(
                cachePricing.cache_write_price_per_million,
                "Cache write price"
            )
            : 0;

        // Repeated prefix tokens are split into:
        // 1. Cache writes
        // 2. Cache hits
        // 3. Uncached input tokens
        const repeatedTokens =
            standardInputTokens * repeatedPrefixShare;

        const writeTokens =
            repeatedTokens * cacheWriteShare;

        const hitTokens =
            repeatedTokens - writeTokens;

        const uncachedTokens =
            standardInputTokens - repeatedTokens;

        normalInputCost =
            (uncachedTokens / 1_000_000) *
            optimizedInputPrice;

        cachedInputCost =
            (hitTokens / 1_000_000) *
            cachedInputPrice;

        cacheWriteCost =
            (writeTokens / 1_000_000) *
            cacheWritePrice;

        const inputCostAfterCaching =
            normalInputCost +
            cachedInputCost +
            cacheWriteCost;

        const inputCostBeforeCaching =
            (standardInputTokens / 1_000_000) *
            optimizedInputPrice;

        cachingSavings =
            inputCostBeforeCaching - inputCostAfterCaching;
    }

    const standardOutputCost =
        (standardOutputTokens / 1_000_000) *
        optimizedOutputPrice;

    const standardCost =
        normalInputCost +
        cachedInputCost +
        cacheWriteCost +
        standardOutputCost;

    // 14. Combine all traffic segment costs before the discount.
    const preDiscountCost =
        routedCost +
        batchCost +
        standardCost;

    // 15. Calculate individual optimization contributions.
    // These components reconcile to baselineCost - preDiscountCost.
    const optimizationSavings =
        modelDowngradeSavings +
        routingSavings +
        batchSavings +
        cachingSavings;

    // 16. Apply Meterline's assumed 20% discount separately.
    const meterlineDiscount =
        preDiscountCost * METERLINE_DISCOUNT_RATE;

    const optimizedMonthlyCost =
        preDiscountCost - meterlineDiscount;

    // 17. Total savings include optimization and Meterline discount.
    const totalMonthlySavings =
        optimizationSavings + meterlineDiscount;

    // 18. Verify the accounting identity before returning results.
    const expectedSavings =
        baselineCost - optimizedMonthlyCost;

    const accountingDifference =
        Math.abs(totalMonthlySavings - expectedSavings);

    if (accountingDifference > 0.000001) {
        throw new Error(
            "Optimization accounting mismatch. Check traffic allocation and savings calculations."
        );
    }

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

        optimizationSavings: round(optimizationSavings),

        // Structured breakdown for the Results page and chart.
        optimizationBreakdown: {
            modelDowngradeSavings: round(modelDowngradeSavings),
            routingSavings: round(routingSavings),
            batchSavings: round(batchSavings),
            cachingSavings: round(cachingSavings),
            optimizationSavings: round(optimizationSavings),
            meterlineDiscount: round(meterlineDiscount),
            totalMonthlySavings: round(totalMonthlySavings)
        },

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
            standardShare,
            cachingAppliedToStandardTrafficOnly: true
        }
    };
}

module.exports = {
    calculateCombinedOptimization
};
