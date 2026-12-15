
function calculateRoutingCost({
    currentModelCost,
    cheaperModelCost,
    eligibleRequestShare
}) {
    if (
        !Number.isFinite(currentModelCost) ||
        currentModelCost < 0
    ) {
        throw new Error("Current model cost must be non-negative.");
    }

    if (
        !Number.isFinite(cheaperModelCost) ||
        cheaperModelCost < 0
    ) {
        throw new Error("Cheaper model cost must be non-negative.");
    }

    if (
        !Number.isFinite(eligibleRequestShare) ||
        eligibleRequestShare < 0 ||
        eligibleRequestShare > 1
    ) {
        throw new Error(
            "Eligible request share must be between 0 and 1."
        );
    }

    if (cheaperModelCost >= currentModelCost &&
        eligibleRequestShare > 0) {
        throw new Error(
            "The alternative model must be cheaper for routing optimization."
        );
    }

    const requestsOnCurrentModelShare =
        1 - eligibleRequestShare;

    const currentRouteCost =
        currentModelCost * requestsOnCurrentModelShare;

    const cheaperRouteCost =
        cheaperModelCost * eligibleRequestShare;

    const optimizedMonthlyCost =
        currentRouteCost + cheaperRouteCost;

    const monthlySavings =
        currentModelCost - optimizedMonthlyCost;

    const savingsPercentage =
        currentModelCost === 0
            ? 0
            : (monthlySavings / currentModelCost) * 100;

    return {
        currentModelShare: requestsOnCurrentModelShare,
        cheaperModelShare: eligibleRequestShare,
        currentRouteCost: Number(currentRouteCost.toFixed(6)),
        cheaperRouteCost: Number(cheaperRouteCost.toFixed(6)),
        originalMonthlyCost: Number(currentModelCost.toFixed(6)),
        optimizedMonthlyCost: Number(
            optimizedMonthlyCost.toFixed(6)
        ),
        monthlySavings: Number(monthlySavings.toFixed(6)),
        savingsPercentage: Number(savingsPercentage.toFixed(6)),
        rationale:
            `${(eligibleRequestShare * 100).toFixed(1)}% of eligible requests ` +
            "are routed to the cheaper model; the remaining requests " +
            "stay on the current model."
    };
}

module.exports = {
    calculateRoutingCost
};
