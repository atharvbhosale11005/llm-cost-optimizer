
const {
    getModelPricingForComparison,
    getModelPricing
} = require("./pricingService");

const {
    recommendCheaperModels
} = require("./recommendationService");

const {
    calculateCombinedOptimization
} = require("./combinedOptimizer");

async function optimizeWorkload({
    currentModelId,
    workload,
    taskType,
    qualityRequirement,
    routingShare = 0,
    batchShare = 0,
    cacheOptions = null,
    pricingOptions = {}
}) {
    // 1. Validate required inputs.
    if (
        !currentModelId ||
        !workload ||
        !taskType ||
        !qualityRequirement
    ) {
        throw new Error(
            "Current model, workload, task type and quality requirement are required."
        );
    }

    if (
        !Number.isFinite(routingShare) ||
        routingShare < 0 ||
        routingShare > 1
    ) {
        throw new Error(
            "Routing share must be between 0 and 1."
        );
    }

    if (
        !Number.isFinite(batchShare) ||
        batchShare < 0 ||
        batchShare > 1
    ) {
        throw new Error(
            "Batch share must be between 0 and 1."
        );
    }

    if (routingShare + batchShare > 1) {
        throw new Error(
            "Routing and batch shares cannot exceed 100% combined."
        );
    }

    if (
        !pricingOptions ||
        typeof pricingOptions !== "object" ||
        Array.isArray(pricingOptions)
    ) {
        throw new Error("Pricing options must be a valid object.");
    }

    // 2. Validate cache configuration.
    if (cacheOptions !== null) {
        if (
            typeof cacheOptions !== "object" ||
            Array.isArray(cacheOptions)
        ) {
            throw new Error("Cache options must be a valid object.");
        }

        if (
            !Number.isInteger(cacheOptions.cacheDurationMinutes) ||
            cacheOptions.cacheDurationMinutes <= 0
        ) {
            throw new Error(
                "Cache duration must be a positive integer."
            );
        }

        if (
            !Number.isFinite(cacheOptions.repeatedPrefixShare) ||
            cacheOptions.repeatedPrefixShare < 0 ||
            cacheOptions.repeatedPrefixShare > 1
        ) {
            throw new Error(
                "Repeated prefix share must be between 0 and 1."
            );
        }

        if (
            !Number.isFinite(cacheOptions.cacheWriteShare) ||
            cacheOptions.cacheWriteShare < 0 ||
            cacheOptions.cacheWriteShare > 1
        ) {
            throw new Error(
                "Cache write share must be between 0 and 1."
            );
        }
    }

    // 3. Determine whether caching is actually being used.
    const cachingEnabled =
        cacheOptions !== null &&
        (
            cacheOptions.repeatedPrefixShare > 0 ||
            cacheOptions.cacheWriteShare > 0
        );

    // 4. Fetch original model pricing.
    const currentPricing = await getModelPricingForComparison(
        currentModelId,
        pricingOptions
    );

    if (!currentPricing) {
        throw new Error(
            `Pricing information is unavailable for model ${currentModelId}.`
        );
    }

    // 5. Find cheaper models meeting the quality requirement.
    const recommendationResult = await recommendCheaperModels({
        currentModelId,
        workload,
        taskType,
        qualityRequirement,
        pricingOptions
    });

    const recommendations = Array.isArray(
        recommendationResult?.recommendations
    )
        ? recommendationResult.recommendations
        : [];

    let selectedDowngrade = null;
    let selectedAlternative = null;

    let optimizedPricing = currentPricing;
    let routedPricing = null;

    let effectiveModelId = currentModelId;

    // 6. Select downgrade OR partial routing.
    if (routingShare > 0) {
        selectedAlternative = recommendations[0] || null;

        if (!selectedAlternative?.modelId) {
            throw new Error(
                "No suitable cheaper model is available for routing."
            );
        }

        routedPricing = await getModelPricingForComparison(
            selectedAlternative.modelId,
            pricingOptions
        );

        if (!routedPricing) {
            throw new Error(
                "Pricing information for the selected routing model is unavailable."
            );
        }
    } else {
        selectedDowngrade = recommendations[0] || null;

        if (selectedDowngrade) {
            if (!selectedDowngrade.modelId) {
                throw new Error(
                    "The selected downgrade recommendation has no model ID."
                );
            }

            optimizedPricing = await getModelPricingForComparison(
                selectedDowngrade.modelId,
                pricingOptions
            );

            if (!optimizedPricing) {
                throw new Error(
                    "Pricing information for the selected downgrade model is unavailable."
                );
            }

            effectiveModelId = selectedDowngrade.modelId;
        }
    }

    // 7. Fetch cache pricing ONLY when caching is actually enabled.
    let cachePricing = null;

    if (cachingEnabled) {
        try {
            cachePricing = await getModelPricing(
                effectiveModelId,
                {
                    ...pricingOptions,
                    cacheDurationMinutes:
                        cacheOptions.cacheDurationMinutes
                }
            );
        } catch (error) {
            throw new Error(
                `Caching is unavailable for the selected model and duration: ${error.message}`
            );
        }

        if (!cachePricing) {
            throw new Error(
                "Cache pricing is unavailable for the selected model."
            );
        }
    }

    // 8. Calculate combined optimization.
    const optimization = calculateCombinedOptimization({
        workload,
        currentPricing,
        optimizedPricing,
        routedPricing,
        routingShare,
        batchShare,

        // Pass null when caching is not actually being used.
        cacheOptions: cachingEnabled
            ? {
                repeatedPrefixShare:
                    cacheOptions.repeatedPrefixShare,

                cacheWriteShare:
                    cacheOptions.cacheWriteShare
            }
            : null,

        cachePricing
    });

    // 9. Return complete optimization results.
    return {
        currentModelId,

        optimizedModelId: effectiveModelId,

        selectedDowngrade,

        selectedRoutingModel: selectedAlternative,

        taskType,

        qualityRequirement,

        currentMonthlyCost:
            optimization.baselineMonthlyCost,

        optimizedBaseCost:
            optimization.optimizedBaseCost,

        preDiscountCost:
            optimization.preDiscountCost,

        optimizedMonthlyCost:
            optimization.optimizedMonthlyCost,

        optimizationSavings:
            optimization.optimizationSavings,

        meterlineDiscountRate:
            optimization.meterlineDiscountRate,

        meterlineDiscount:
            optimization.meterlineDiscount,

        monthlySavings:
            optimization.totalMonthlySavings,

        annualSavings:
            optimization.annualSavings,

        savingsPercentage:
            optimization.savingsPercentage,

        recommendations,

        optimizationBreakdown: {
            ...optimization.optimizationBreakdown,

            preDiscountCost:
                optimization.preDiscountCost
        },

        trafficAllocation:
            optimization.trafficAllocation
    };
}

module.exports = {
    optimizeWorkload
};
