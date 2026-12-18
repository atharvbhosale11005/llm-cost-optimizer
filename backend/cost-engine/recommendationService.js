
const pool = require("../config/db");

const {
    calculateWorkloadCost
} = require("./costCalculator");

const {
    getModelPricingForComparison
} = require("./pricingService");

const QUALITY_REQUIREMENTS = {
    must_stay_frontier: ["frontier"],
    good_enough: ["mid_tier", "frontier"],
    cheapest_that_works: ["small", "mid_tier", "frontier"]
};

const QUALITY_TIER_RANK = {
    small: 1,
    mid_tier: 2,
    frontier: 3
};

const SUPPORTED_TASK_TYPES = [
    "chat",
    "classification_extraction",
    "summarisation",
    "code_generation",
    "rag_qa",
    "agentic"
];

function roundCost(value) {
    return Number(value.toFixed(6));
}

function validateWorkloadCost(cost, modelName) {
    if (
        !cost ||
        !Number.isFinite(cost.totalMonthlyCost) ||
        cost.totalMonthlyCost < 0
    ) {
        throw new Error(
            `Invalid workload cost calculated for model ${modelName}.`
        );
    }

    return cost.totalMonthlyCost;
}

async function recommendCheaperModels({
    currentModelId,
    workload,
    taskType,
    qualityRequirement,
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

    if (!SUPPORTED_TASK_TYPES.includes(taskType)) {
        throw new Error("Unsupported task type.");
    }

    const eligibleTiers =
        QUALITY_REQUIREMENTS[qualityRequirement];

    if (!eligibleTiers) {
        throw new Error("Invalid quality requirement.");
    }

    if (
        !pricingOptions ||
        typeof pricingOptions !== "object" ||
        Array.isArray(pricingOptions)
    ) {
        throw new Error("Pricing options must be a valid object.");
    }

    // 2. Fetch the current model and its task classification.
    const currentModelQuery = `
        SELECT
            m.id,
            m.model_name,
            m.api_model_id,
            m.model_category,
            p.name AS provider_name,
            mt.quality_tier
        FROM models m
        JOIN providers p
            ON p.id = m.provider_id
        LEFT JOIN model_task_tiers mt
            ON mt.model_id = m.id
           AND mt.task_type = $2
        WHERE m.id = $1
          AND m.is_active = TRUE
    `;

    const currentResult = await pool.query(
        currentModelQuery,
        [currentModelId, taskType]
    );

    if (currentResult.rows.length === 0) {
        throw new Error(
            "Current model was not found or is inactive."
        );
    }

    const currentModel = currentResult.rows[0];

    if (!currentModel.quality_tier) {
        throw new Error(
            "Current model has no quality classification for this task."
        );
    }

    const currentTierRank =
        QUALITY_TIER_RANK[currentModel.quality_tier];

    if (!currentTierRank) {
        throw new Error(
            "Current model has an invalid quality classification."
        );
    }

    // 3. Ensure the current model meets the selected quality requirement.
    if (!eligibleTiers.includes(currentModel.quality_tier)) {
        throw new Error(
            "The current model does not meet the selected quality requirement for this task."
        );
    }

    // 4. Calculate the original workload cost.
    const currentPricing = await getModelPricingForComparison(
        currentModelId,
        pricingOptions
    );

    if (!currentPricing) {
        throw new Error(
            "Current model pricing is unavailable."
        );
    }

    const currentCost = calculateWorkloadCost(
        workload,
        currentPricing
    );

    const currentMonthlyCost = validateWorkloadCost(
        currentCost,
        currentModel.model_name
    );

    // 5. Find eligible active alternative models for the same task.
    const candidateQuery = `
        SELECT DISTINCT
            m.id,
            m.model_name,
            m.api_model_id,
            m.model_category,
            p.name AS provider_name,
            mt.quality_tier
        FROM models m
        JOIN providers p
            ON p.id = m.provider_id
        JOIN model_task_tiers mt
            ON mt.model_id = m.id
        WHERE mt.task_type = $1
          AND mt.quality_tier = ANY($2::varchar[])
          AND m.is_active = TRUE
          AND m.id != $3
        ORDER BY m.model_name
    `;

    const candidateResult = await pool.query(
        candidateQuery,
        [
            taskType,
            eligibleTiers,
            currentModelId
        ]
    );

    // 6. Calculate the cost of each eligible candidate.
    const recommendations = [];

    for (const candidate of candidateResult.rows) {
        const candidateTierRank =
            QUALITY_TIER_RANK[candidate.quality_tier];

        // Do not recommend a candidate above the current model's tier.
        if (
            !candidateTierRank ||
            candidateTierRank > currentTierRank
        ) {
            continue;
        }

        let candidatePricing;

        try {
            candidatePricing = await getModelPricingForComparison(
                candidate.id,
                pricingOptions
            );
        } catch (error) {
            // Skip candidates with no active pricing.
            // Do not suppress unrelated database or application errors.
            if (
                error.message &&
                error.message.startsWith(
                    "No active pricing record found"
                )
            ) {
                continue;
            }

            throw error;
        }

        if (!candidatePricing) {
            continue;
        }

        const candidateCost = calculateWorkloadCost(
            workload,
            candidatePricing
        );

        const candidateMonthlyCost = validateWorkloadCost(
            candidateCost,
            candidate.model_name
        );

        const monthlySavings =
            currentMonthlyCost - candidateMonthlyCost;

        // Recommend only genuinely cheaper alternatives.
        if (monthlySavings <= 0) {
            continue;
        }

        const savingsPercentage =
            currentMonthlyCost === 0
                ? 0
                : (
                    monthlySavings /
                    currentMonthlyCost
                ) * 100;

        recommendations.push({
            modelId: candidate.id,
            modelName: candidate.model_name,
            apiModelId: candidate.api_model_id,
            providerName: candidate.provider_name,
            modelCategory: candidate.model_category,
            qualityTier: candidate.quality_tier,

            monthlyCost: roundCost(candidateMonthlyCost),

            monthlySavings: roundCost(monthlySavings),

            savingsPercentage: roundCost(savingsPercentage)
        });
    }

    // 7. Rank candidates by quality first, then savings.
    // This avoids automatically preferring the lowest-quality model.
    recommendations.sort((a, b) => {
        const tierDifference =
            QUALITY_TIER_RANK[b.qualityTier] -
            QUALITY_TIER_RANK[a.qualityTier];

        if (tierDifference !== 0) {
            return tierDifference;
        }

        return b.monthlySavings - a.monthlySavings;
    });

    // 8. Return up to three candidates.
    const topRecommendations =
        recommendations.slice(0, 3);

    return {
        currentModel: {
            modelId: currentModel.id,
            modelName: currentModel.model_name,
            providerName: currentModel.provider_name,
            qualityTier: currentModel.quality_tier,
            monthlyCost: roundCost(currentMonthlyCost)
        },

        taskType,

        qualityRequirement,

        recommendations: topRecommendations,

        totalEligibleAlternatives: recommendations.length,

        candidateComparisonCount:
            topRecommendations.length
    };
}

module.exports = {
    recommendCheaperModels
};
