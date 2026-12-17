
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

async function recommendCheaperModels({
    currentModelId,
    workload,
    taskType,
    qualityRequirement,
    pricingOptions = {}
}) {
    if (!currentModelId || !workload || !taskType || !qualityRequirement) {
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

    // 1. Fetch the current model and its task classification.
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
        throw new Error("Current model was not found or is inactive.");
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

    const currentPricing = await getModelPricingForComparison(
        currentModelId,
        pricingOptions
    );

    const currentCost = calculateWorkloadCost(
        workload,
        currentPricing
    );

    // 2. Find active alternative models for the same task.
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

    // 3. Calculate the cost of each eligible candidate.
    const recommendations = [];

    for (const candidate of candidateResult.rows) {
        const candidateTierRank =
            QUALITY_TIER_RANK[candidate.quality_tier];

        // Only consider models at the same or lower quality tier.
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
            if (
                error.message.startsWith(
                    "No active pricing record found"
                )
            ) {
                continue;
            }

            throw error;
        }

        const candidateCost = calculateWorkloadCost(
            workload,
            candidatePricing
        );

        const monthlySavings =
            currentCost.totalMonthlyCost -
            candidateCost.totalMonthlyCost;

        // Only recommend models that are actually cheaper.
        if (monthlySavings <= 0) {
            continue;
        }

        const savingsPercentage =
            currentCost.totalMonthlyCost === 0
                ? 0
                : (
                    monthlySavings /
                    currentCost.totalMonthlyCost
                ) * 100;

        recommendations.push({
            modelId: candidate.id,
            modelName: candidate.model_name,
            apiModelId: candidate.api_model_id,
            providerName: candidate.provider_name,
            modelCategory: candidate.model_category,
            qualityTier: candidate.quality_tier,
            monthlyCost: candidateCost.totalMonthlyCost,
            monthlySavings: roundCost(monthlySavings),
            savingsPercentage: roundCost(savingsPercentage)
        });
    }

    // 4. Rank candidates by greatest monthly savings.
    recommendations.sort(
        (a, b) => b.monthlySavings - a.monthlySavings
    );

    return {
        currentModel: {
            modelId: currentModel.id,
            modelName: currentModel.model_name,
            providerName: currentModel.provider_name,
            qualityTier: currentModel.quality_tier,
            monthlyCost: currentCost.totalMonthlyCost
        },
        taskType,
        qualityRequirement,
        recommendations: recommendations.slice(0, 3),
        totalEligibleAlternatives: recommendations.length
    };
}

module.exports = {
    recommendCheaperModels
};
