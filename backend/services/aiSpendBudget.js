
const pool = require("../config/db");

const DAILY_LIMIT_USD = 5;
const MAX_INPUT_TOKENS = 9000;
const MAX_OUTPUT_TOKENS = 2048;

// Conservative Gemini 3.8 Flash rates.
// These rates also cover the announced January 2027 price increase.
const INPUT_PRICE_PER_MILLION = 1.50;
const OUTPUT_PRICE_PER_MILLION = 7.50;

function getReservationAmount() {
    const inputCost =
        (MAX_INPUT_TOKENS / 1_000_000) *
        INPUT_PRICE_PER_MILLION;

    const outputCost =
        (MAX_OUTPUT_TOKENS / 1_000_000) *
        OUTPUT_PRICE_PER_MILLION;

    return Number((inputCost + outputCost).toFixed(6));
}

async function reserveDailyBudget() {
    const amount = getReservationAmount();

    const result = await pool.query(
        `
        INSERT INTO ai_daily_spend (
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
                ai_daily_spend.reserved_usd + EXCLUDED.reserved_usd,
            updated_at = NOW()
        WHERE
            ai_daily_spend.reserved_usd + EXCLUDED.reserved_usd
            <= $2
        RETURNING reserved_usd
        `,
        [amount, DAILY_LIMIT_USD]
    );

    return {
        allowed: result.rows.length > 0,
        reservedUsd: amount,
        dailyLimitUsd: DAILY_LIMIT_USD
    };
}

module.exports = {
    reserveDailyBudget,
    getReservationAmount,
    DAILY_LIMIT_USD,
    MAX_OUTPUT_TOKENS
};
