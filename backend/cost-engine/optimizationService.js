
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

    // 1. Fetch original model pricing.
    const currentPricing = await getModelPricingForComparison(
        currentModelId,
        pricingOptions
    );

    // 2. Find cheaper models that meet the quality requirement.
    const recommendationResult = await recommendCheaperModels({
        currentModelId,
        workload,
        taskType,
        qualityRequirement,
        pricingOptions
    });

    let selectedDowngrade = null;
    let selectedAlternative = null;

    let optimizedPricing = currentPricing;
    let routedPricing = null;

    let effectiveModelId = currentModelId;

    // 3. Choose downgrade OR routing.
    if (routingShare > 0) {
        // Routing keeps the original model as the base model.
        // Only the specified percentage uses the cheaper model.
        selectedAlternative =
            recommendationResult.recommendations[0] || null;

        if (!selectedAlternative) {
            throw new Error(
                "No cheaper model is available for routing."
            );
        }

        routedPricing = await getModelPricingForComparison(
            selectedAlternative.modelId,
            pricingOptions
        );
    } else {
        // Without routing, downgrade the complete workload.
        selectedDowngrade =
            recommendationResult.recommendations[0] || null;

        if (selectedDowngrade) {
            optimizedPricing = await getModelPricingForComparison(
                selectedDowngrade.modelId,
                pricingOptions
            );

            effectiveModelId = selectedDowngrade.modelId;
        }
    }

    // 4. Fetch caching pricing for the effective base model.
    let cachePricing = null;

    if (cacheOptions !== null) {
        if (
            !Number.isInteger(cacheOptions.cacheDurationMinutes) ||
            cacheOptions.cacheDurationMinutes <= 0
        ) {
            throw new Error(
                "Cache duration must be a positive integer."
            );
        }

        cachePricing = await getModelPricing(
            effectiveModelId,
            {
                ...pricingOptions,
                cacheDurationMinutes:
                    cacheOptions.cacheDurationMinutes
            }
        );
    }

    // 5. Calculate combined optimization.
    const optimization = calculateCombinedOptimization({
        workload,
        currentPricing,
        optimizedPricing,
        routedPricing,
        routingShare,
        batchShare,

        cacheOptions: cacheOptions === null
            ? null
            : {
                repeatedPrefixShare:
                    cacheOptions.repeatedPrefixShare,

                cacheWriteShare:
                    cacheOptions.cacheWriteShare
            },

        cachePricing
    });

    // 6. Return complete optimization results.
    return {
        currentModelId,

        optimizedModelId: effectiveModelId,

        selectedDowngrade,

        selectedRoutingModel: selectedAlternative,

        taskType,

        qualityRequirement,

        currentMonthlyCost:
            optimization.baselineMonthlyCost,

        optimizedMonthlyCost:
            optimization.optimizedMonthlyCost,

        monthlySavings:
            optimization.totalMonthlySavings,

        annualSavings:
            optimization.annualSavings,

        savingsPercentage:
            optimization.savingsPercentage,

        recommendations:
            recommendationResult.recommendations,

        optimizationBreakdown: {
            modelDowngradeSavings:
                optimization.modelDowngradeSavings,

            routingSavings:
                optimization.routingSavings,

            batchSavings:
                optimization.batchSavings,

            cachingSavings:
                optimization.cachingSavings,

            meterlineDiscount:
                optimization.meterlineDiscount,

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
