
const express = require("express");
const router = express.Router();

const pool = require("../config/db");

function isValidDate(date) {
    if (typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
    }

    const parsedDate = new Date(`${date}T00:00:00.000Z`);

    return !Number.isNaN(parsedDate.getTime()) &&
        parsedDate.toISOString().slice(0, 10) === date;
}

// GET /api/models
router.get("/", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                m.id,
                m.model_name,
                m.api_model_id,
                m.model_category,
                m.is_open_weight,
                m.documentation_url,
                m.verified_on,
                p.id AS provider_id,
                p.name AS provider_name,
                p.website_url
            FROM models m
            JOIN providers p
                ON p.id = m.provider_id
            WHERE m.is_active = TRUE
            ORDER BY p.name, m.model_name
        `);

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            data: result.rows
        });

    } catch (error) {
        console.error("Model catalogue error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve model catalogue."
        });
    }
});

// GET /api/models/:id/pricing
router.get("/:id/pricing", async (req, res) => {
    try {
        const { id } = req.params;

        const date = req.query.date === undefined
            ? new Date().toISOString().slice(0, 10)
            : req.query.date;

        if (!isValidDate(date)) {
            return res.status(400).json({
                success: false,
                message: "Invalid date. Use YYYY-MM-DD format with a valid calendar date."
            });
        }

        const pricingTier =
            req.query.pricingTier || "standard";

        if (!["standard", "peak", "off_peak"].includes(pricingTier)) {
            return res.status(400).json({
                success: false,
                message: "Invalid pricing tier."
            });
        }

        // Confirm that the requested model exists and is active.
        const modelResult = await pool.query(
            `
            SELECT id, model_name, api_model_id
            FROM models
            WHERE id = $1
              AND is_active = TRUE
            `,
            [id]
        );

        if (modelResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Active model not found."
            });
        }

        const pricingResult = await pool.query(
            `
            SELECT
                id,
                model_id,
                input_price_per_million,
                output_price_per_million,
                cached_input_price_per_million,
                cache_write_price_per_million,
                cache_write_duration_minutes,
                batch_input_price_per_million,
                batch_output_price_per_million,
                currency,
                pricing_tier,
                pricing_notes,
                source_url,
                checked_on,
                effective_from,
                effective_to
            FROM pricing
            WHERE model_id = $1
              AND pricing_tier = $2
              AND effective_from <= $3
              AND (
                  effective_to IS NULL
                  OR effective_to >= $3
              )
            ORDER BY cache_write_duration_minutes NULLS FIRST
            `,
            [id, pricingTier, date]
        );

        if (pricingResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "No active pricing records found for this model."
            });
        }

        return res.status(200).json({
            success: true,
            model: modelResult.rows[0],
            date,
            pricingTier,
            count: pricingResult.rows.length,
            data: pricingResult.rows
        });

    } catch (error) {
        console.error("Model pricing error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve model pricing."
        });
    }
});

module.exports = router;
