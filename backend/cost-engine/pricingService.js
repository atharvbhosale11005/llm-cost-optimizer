
const pool = require("../config/db");

const VALID_TIERS = ["standard", "peak", "off_peak"];
const VALID_TIER_MODES = ["auto", ...VALID_TIERS];

function validateModelId(modelId) {
    if (
        modelId === null ||
        modelId === undefined ||
        String(modelId).trim() === ""
    ) {
        throw new Error("Model ID is required.");
    }
}

function validatePricingOptions(options = {}) {
    if (
        !options ||
        typeof options !== "object" ||
        Array.isArray(options)
    ) {
        throw new Error("Pricing options must be a valid object.");
    }

    const {
        pricingTier = "auto",
        deepSeekPricingTier = "off_peak",
        date = new Date().toISOString().slice(0, 10)
    } = options;

    if (!VALID_TIER_MODES.includes(pricingTier)) {
        throw new Error("Invalid pricing tier.");
    }

    if (!["peak", "off_peak"].includes(deepSeekPricingTier)) {
        throw new Error(
            "DeepSeek pricing tier must be peak or off_peak."
        );
    }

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

    return {
        pricingTier,
        deepSeekPricingTier,
        date
    };
}

function validateCacheDuration(cacheDurationMinutes) {
    if (
        !Number.isInteger(cacheDurationMinutes) ||
        cacheDurationMinutes <= 0
    ) {
        throw new Error(
            "Cache duration must be a positive integer."
        );
    }
}

function resolvePricingTier(records, options) {
    const availableTiers = [
        ...new Set(records.map((record) => record.pricing_tier))
    ];

    if (options.pricingTier !== "auto") {
        if (!availableTiers.includes(options.pricingTier)) {
            throw new Error(
                `No active ${options.pricingTier} pricing is available for this model.`
            );
        }

        return options.pricingTier;
    }

    if (availableTiers.includes("standard")) {
        return "standard";
    }

    const preferredTier = options.deepSeekPricingTier;

    if (availableTiers.includes(preferredTier)) {
        return preferredTier;
    }

    if (availableTiers.length === 1) {
        return availableTiers[0];
    }

    throw new Error(
        `Pricing tier is ambiguous. Available tiers: ${availableTiers.join(", ")}.`
    );
}

function assertConsistentBasePricing(records) {
    const fields = [
        "input_price_per_million",
        "output_price_per_million",
        "batch_input_price_per_million",
        "batch_output_price_per_million"
    ];

    const reference = records[0];

    for (const field of fields) {
        const referenceValue = reference[field];

        const inconsistent = records.some((record) => {
            const value = record[field];

            if (
                referenceValue === null ||
                referenceValue === undefined ||
                value === null ||
                value === undefined
            ) {
                return referenceValue !== value;
            }

            return Number(referenceValue) !== Number(value);
        });

        if (inconsistent) {
            throw new Error(
                `Multiple different ${field} values found for this model. Pricing comparison is ambiguous.`
            );
        }
    }
}

async function fetchActivePricingRecords(modelId, options) {
    const result = await pool.query(
        `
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
        FROM public.pricing
        WHERE model_id = $1
          AND effective_from <= $2
          AND (
              effective_to IS NULL
              OR effective_to >= $2
          )
        ORDER BY
            pricing_tier,
            cache_write_duration_minutes NULLS FIRST,
            effective_from DESC
        `,
        [modelId, options.date]
    );

    if (result.rows.length === 0) {
        throw new Error(
            "No active pricing record found for this model."
        );
    }

    return result.rows;
}

async function getModelPricingForComparison(modelId, options = {}) {
    validateModelId(modelId);

    const validatedOptions = validatePricingOptions(options);

    const records = await fetchActivePricingRecords(
        modelId,
        validatedOptions
    );

    const selectedTier = resolvePricingTier(
        records,
        validatedOptions
    );

    const tierRecords = records.filter(
        (record) => record.pricing_tier === selectedTier
    );

    assertConsistentBasePricing(tierRecords);

    return (
        tierRecords.find(
            (record) =>
                record.cache_write_duration_minutes === null
        ) || tierRecords[0]
    );
}

async function getModelPricing(modelId, options = {}) {
    validateModelId(modelId);

    const validatedOptions = validatePricingOptions(options);

    const {
        cacheDurationMinutes = null,
        requireCacheWrite = true
    } = options;

    if (cacheDurationMinutes === null) {
        return getModelPricingForComparison(
            modelId,
            validatedOptions
        );
    }

    validateCacheDuration(cacheDurationMinutes);

    const records = await fetchActivePricingRecords(
        modelId,
        validatedOptions
    );

    const selectedTier = resolvePricingTier(
        records,
        validatedOptions
    );

    const matchingRecords = records.filter((record) => {
        const duration = record.cache_write_duration_minutes;

        return (
            record.pricing_tier === selectedTier &&
            duration !== null &&
            duration !== undefined &&
            Number(duration) === cacheDurationMinutes
        );
    });

    if (matchingRecords.length === 0) {
        const availableDurations = records
            .filter(
                (record) =>
                    record.pricing_tier === selectedTier &&
                    record.cache_write_duration_minutes !== null
            )
            .map((record) =>
                Number(record.cache_write_duration_minutes)
            );

        throw new Error(
            `No active cache pricing record found for model ${modelId}, tier ${selectedTier}, requested duration ${cacheDurationMinutes} minutes. Available durations: ${availableDurations.join(", ") || "none"}.`
        );
    }

    if (matchingRecords.length > 1) {
        throw new Error(
            "Multiple active cache pricing records found. Pricing data is ambiguous."
        );
    }

    const pricing = matchingRecords[0];

    if (
        pricing.cached_input_price_per_million === null ||
        pricing.cached_input_price_per_million === undefined
    ) {
        throw new Error(
            "Cached input pricing is unavailable for this model."
        );
    }

    if (
        requireCacheWrite &&
        (
            pricing.cache_write_price_per_million === null ||
            pricing.cache_write_price_per_million === undefined
        )
    ) {
        throw new Error(
            "Cache write pricing is unavailable for this model."
        );
    }

    return pricing;
}

module.exports = {
    getModelPricing,
    getModelPricingForComparison,
    validatePricingOptions,
    resolvePricingTier
};
