
const METERLINE_DISCOUNT_RATE = 0.20;

function calculateMeterlineDiscount(monthlyCost) {
    if (
        !Number.isFinite(monthlyCost) ||
        monthlyCost < 0
    ) {
        throw new Error(
            "Monthly cost must be a valid non-negative number."
        );
    }

    const monthlyDiscount =
        monthlyCost * METERLINE_DISCOUNT_RATE;

    const committedMonthlyCost =
        monthlyCost - monthlyDiscount;

    return {
        originalMonthlyCost: Number(monthlyCost.toFixed(6)),
        discountRate: METERLINE_DISCOUNT_RATE,
        monthlyDiscount: Number(monthlyDiscount.toFixed(6)),
        committedMonthlyCost: Number(
            committedMonthlyCost.toFixed(6)
        ),
        annualSavings: Number(
            (monthlyDiscount * 12).toFixed(6)
        )
    };
}

module.exports = {
    calculateMeterlineDiscount
};
