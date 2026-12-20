
const pool = require("../config/db");

const DAILY_LIMIT_USD = 5;

const MAX_INPUT_TOKENS = 9000;
const MAX_OUTPUT_TOKENS = 2048;

// Estimated pricing assumptions in USD per million tokens.
// Verify these rates against the actual selected model's pricing.
const INPUT_PRICE_PER_MILLION = 1.50;
const OUTPUT_PRICE_PER_MILLION = 7.50;

function calculateCost(inputTokens, outputTokens) {
    const inputCost =
        (inputTokens / 1_000_000) *
        INPUT_PRICE_PER_MILLION;

    const outputCost =
        (outputTokens / 1_000_000) *
        OUTPUT_PRICE_PER_MILLION;

    return Number((inputCost + outputCost).toFixed(6));
}

function getReservationAmount() {
    return calculateCost(
        MAX_INPUT_TOKENS,
        MAX_OUTPUT_TOKENS
    );
}

function getActualUsageCost(usage) {
    const inputTokens = usage?.prompt_tokens;
    const outputTokens = usage?.completion_tokens;

    if (
        typeof inputTokens !== "number" ||
        !Number.isFinite(inputTokens) ||
        inputTokens < 0 ||
        typeof outputTokens !== "number" ||
        !Number.isFinite(outputTokens) ||
        outputTokens < 0
    ) {
        return null;
    }

    return calculateCost(inputTokens, outputTokens);
}

async function reserveDailyBudget() {
    const amount = getReservationAmount();

    const result = await pool.query(
        `
        INSERT INTO public.ai_daily_spend (
            spend_date,
            reserved_usd,
            updated_at
        )
        VALUES (
            (NOW() AT TIME ZONE 'UTC')::date,
            $1,
            NOW()
        )
        ON CONFLICT (spend_date)
        DO UPDATE SET
            reserved_usd =
                public.ai_daily_spend.reserved_usd
                + EXCLUDED.reserved_usd,
            updated_at = NOW()
        WHERE
            public.ai_daily_spend.reserved_usd
            + EXCLUDED.reserved_usd <= $2
        RETURNING spend_date, reserved_usd
        `,
        [amount, DAILY_LIMIT_USD]
    );

    if (result.rows.length === 0) {
        return {
            allowed: false,
            reservedUsd: amount,
            dailyLimitUsd: DAILY_LIMIT_USD
        };
    }

    return {
        allowed: true,
        reservedUsd: amount,
        dailyLimitUsd: DAILY_LIMIT_USD,
        spendDate: result.rows[0].spend_date
    };
}

/**
 * Reconcile a reservation against actual provider usage.
 *
 * The reserved amount is removed and the actual cost is added.
 * If usage is unavailable, the caller should retain the reservation.
 */
async function reconcileDailyBudget(
    spendDate,
    reservedUsd,
    actualUsd
) {
    if (
        !spendDate ||
        !Number.isFinite(reservedUsd) ||
        reservedUsd < 0 ||
        !Number.isFinite(actualUsd) ||
        actualUsd < 0
    ) {
        throw new Error("Invalid daily budget reconciliation data.");
    }

    const result = await pool.query(
        `
        UPDATE public.ai_daily_spend
        SET
            reserved_usd = GREATEST(
                0,
                reserved_usd - $2 + $3
            ),
            updated_at = NOW()
        WHERE spend_date = $1
        RETURNING reserved_usd
        `,
        [spendDate, reservedUsd, actualUsd]
    );

    if (result.rows.length === 0) {
        throw new Error(
            "Daily budget record not found during reconciliation."
        );
    }

    return {
        reconciled: true,
        actualUsd,
        reservedUsd,
        dailyTotalUsd: Number(result.rows[0].reserved_usd)
    };
}

/**
 * Release a reservation when a provider response confirms
 * that the request failed without a successful completion.
 */
async function releaseDailyBudget(spendDate, reservedUsd) {
    return reconcileDailyBudget(
        spendDate,
        reservedUsd,
        0
    );
}

module.exports = {
    reserveDailyBudget,
    reconcileDailyBudget,
    releaseDailyBudget,
    getReservationAmount,
    getActualUsageCost,
    DAILY_LIMIT_USD,
    MAX_INPUT_TOKENS,
    MAX_OUTPUT_TOKENS
};
