
const pool = require("../config/db");

/**
 * Fetch active pricing records for a model.
 *
 * @param {string} modelId - UUID of the model
 * @param {object} options - Pricing lookup options
 * @param {string} options.pricingTier - standard, peak, or off_peak
 * @param {number|null} options.cacheDurationMinutes - Cache duration
 * @param {string} options.date - Pricing date (YYYY-MM-DD)
 */
async function getModelPricing(modelId, options = {}) {
    const {
        pricingTier = "standard",
        cacheDurationMinutes = null,
        date = new Date().toISOString().slice(0, 10)
    } = options;

    const query = `
        SELECT
            id,
            model_id,
            input_price_per_million,
            output_price_per_million,
            cached_input_price_per_million,
            batch_input_price_per_million,
            batch_output_price_per_million,
            cache_write_price_per_million,
            cache_write_duration_minutes,
            pricing_tier,
            effective_from,
            effective_to,
            source_url,
            checked_on
        FROM pricing
        WHERE model_id = $1
          AND pricing_tier = $2
          AND cache_write_duration_minutes
              IS NOT DISTINCT FROM $3
          AND effective_from <= $4
          AND (
              effective_to IS NULL
              OR effective_to >= $4
          )
    `;

    const values = [
        modelId,
        pricingTier,
        cacheDurationMinutes,
        date
    ];

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
        throw new Error("No active pricing record found for this model and configuration.");
    }

    if (result.rows.length > 1) {
        throw new Error("Multiple active pricing records found. Pricing data is ambiguous.");
    }

    return result.rows[0];
}

async function getModelPricingForComparison(
    modelId,
    options = {}
) {
    const {
        pricingTier = "standard",
        date = new Date().toISOString().slice(0, 10)
    } = options;

    const query = `
        SELECT
            id,
            model_id,
            input_price_per_million,
            output_price_per_million,
            cached_input_price_per_million,
            batch_input_price_per_million,
            batch_output_price_per_million,
            cache_write_price_per_million,
            cache_write_duration_minutes,
            pricing_tier,
            effective_from,
            effective_to,
            source_url,
            checked_on
        FROM pricing
        WHERE model_id = $1
          AND pricing_tier = $2
          AND effective_from <= $3
          AND (
              effective_to IS NULL
              OR effective_to >= $3
          )
        ORDER BY cache_write_duration_minutes NULLS FIRST
    `;

    const result = await pool.query(query, [
        modelId,
        pricingTier,
        date
    ]);

    if (result.rows.length === 0) {
        throw new Error(
            "No active pricing record found for this model."
        );
    }

    const firstRecord = result.rows[0];

    const hasDifferentBasePrices = result.rows.some(
        (record) =>
            Number(record.input_price_per_million) !==
                Number(firstRecord.input_price_per_million) ||
            Number(record.output_price_per_million) !==
                Number(firstRecord.output_price_per_million)
    );

    if (hasDifferentBasePrices) {
        throw new Error(
            "Multiple different base prices found for this model. Pricing comparison is ambiguous."
        );
    }

    return firstRecord;
}

module.exports = { getModelPricing, getModelPricingForComparison };
