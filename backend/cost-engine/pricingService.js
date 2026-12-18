
const pool = require("../config/db");

function validatePricingOptions(options = {}) {
    if (
        !options ||
        typeof options !== "object" ||
        Array.isArray(options)
    ) {
        throw new Error("Pricing options must be a valid object.");
    }

    const {
        pricingTier = "standard",
        date = new Date().toISOString().slice(0, 10)
    } = options;

    if (!["standard", "peak", "off_peak"].includes(pricingTier)) {
        throw new Error("Invalid pricing tier.");
    }

    // Validate both the format and the actual calendar date.
    if (
        typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
        throw new Error("Invalid pricing date. Use YYYY-MM-DD.");
    }

    const parsedDate = new Date(`${date}T00:00:00Z`);

    if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== date
    ) {
        throw new Error("Invalid pricing date. Use YYYY-MM-DD.");
    }

    return { pricingTier, date };
}

function validateModelId(modelId) {
    if (
        modelId === null ||
        modelId === undefined ||
        String(modelId).trim() === ""
    ) {
        throw new Error("Model ID is required.");
    }
}

/**
 * Fetch one active pricing record for a model.
 *
 * Cache duration:
 * - null: standard non-cache pricing record
 * - positive integer: matching cache-write duration
 */
async function getModelPricing(modelId, options = {}) {
    validateModelId(modelId);

    const {
        pricingTier,
        date
    } = validatePricingOptions(options);

    const {
        cacheDurationMinutes = null
    } = options;

    if (
        cacheDurationMinutes !== null &&
        (
            !Number.isInteger(cacheDurationMinutes) ||
            cacheDurationMinutes <= 0
        )
    ) {
        throw new Error(
            "Cache duration must be a positive integer."
        );
    }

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

    const result = await pool.query(query, [
        modelId,
        pricingTier,
        cacheDurationMinutes,
        date
    ]);

    if (result.rows.length === 0) {
        throw new Error(
            "No active pricing record found for this model and configuration."
        );
    }

    if (result.rows.length > 1) {
        throw new Error(
            "Multiple active pricing records found. Pricing data is ambiguous."
        );
    }

    const pricing = result.rows[0];

    // Validate cached pricing when a cache-specific record is requested.
    if (cacheDurationMinutes !== null) {
        if (
            pricing.cached_input_price_per_million === null ||
            pricing.cached_input_price_per_million === undefined
        ) {
            throw new Error(
                "Cached input pricing is unavailable for this model."
            );
        }

        if (
            pricing.cache_write_price_per_million === null ||
            pricing.cache_write_price_per_million === undefined
        ) {
            throw new Error(
                "Cache write pricing is unavailable for this model."
            );
        }

        if (
            Number(pricing.cache_write_duration_minutes) !==
            cacheDurationMinutes
        ) {
            throw new Error(
                "Returned cache pricing does not match the requested duration."
            );
        }
    }

    return pricing;
}

/**
 * Fetch standard pricing for model comparison.
 *
 * Reject inconsistent base or batch prices across cache-duration records.
 * This prevents arbitrary selection of pricing when records disagree.
 */
async function getModelPricingForComparison(modelId, options = {}) {
    validateModelId(modelId);

    const {
        pricingTier,
        date
    } = validatePricingOptions(options);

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

    const pricingFields = [
        "input_price_per_million",
        "output_price_per_million",
        "batch_input_price_per_million",
        "batch_output_price_per_million"
    ];

    for (const field of pricingFields) {
        const referenceValue = firstRecord[field];

        const hasDifferentValue = result.rows.some((record) => {
            const value = record[field];

            if (
                referenceValue === null ||
                referenceValue === undefined ||
                value === null ||
                value === undefined
            ) {
                return referenceValue !== value;
            }

            return Number(value) !== Number(referenceValue);
        });

        if (hasDifferentValue) {
            throw new Error(
                `Multiple different ${field} values found for this model. Pricing comparison is ambiguous.`
            );
        }
    }

    // Return the record with no cache-write duration where available.
    // Otherwise retain the first valid record.
    const standardRecord =
        result.rows.find(
            (record) =>
                record.cache_write_duration_minutes === null
        ) || firstRecord;

    return standardRecord;
}

module.exports = {
    getModelPricing,
    getModelPricingForComparison
};
