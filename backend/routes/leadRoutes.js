
const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const { sendReportEmail } = require("../services/emailService");

// Validation patterns
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Normalize optional string fields.
function normalizeOptionalField(value) {
    if (value === undefined || value === null) {
        return null;
    }

    return value.trim() || null;
}

// POST /api/leads
router.post("/", async (req, res) => {
    try {
        // Validate request body.
        if (
            !req.body ||
            typeof req.body !== "object" ||
            Array.isArray(req.body)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid request body."
            });
        }

        const {
            email,
            company = null,
            role = null,
            spendBand = null
        } = req.body;

        // Support camelCase and snake_case.
        const rawPublicId =
            req.body.publicId ??
            req.body.public_id ??
            null;

        // -----------------------------------------
        // 1. Validate email
        // -----------------------------------------

        if (
            typeof email !== "string" ||
            email.trim().length === 0 ||
            email.trim().length > 255
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid email address is required."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (!EMAIL_PATTERN.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address."
            });
        }

        // -----------------------------------------
        // 2. Validate optional fields
        // -----------------------------------------

        if (
            (company !== null &&
                company !== undefined &&
                typeof company !== "string") ||
            (role !== null &&
                role !== undefined &&
                typeof role !== "string") ||
            (spendBand !== null &&
                spendBand !== undefined &&
                typeof spendBand !== "string")
        ) {
            return res.status(400).json({
                success: false,
                message: "One or more optional lead fields are invalid."
            });
        }

        const normalizedCompany =
            normalizeOptionalField(company);

        const normalizedRole =
            normalizeOptionalField(role);

        const normalizedSpendBand =
            normalizeOptionalField(spendBand);

        if (
            (normalizedCompany &&
                normalizedCompany.length > 255) ||
            (normalizedRole &&
                normalizedRole.length > 100) ||
            (normalizedSpendBand &&
                normalizedSpendBand.length > 100)
        ) {
            return res.status(400).json({
                success: false,
                message: "One or more optional lead fields exceed the allowed length."
            });
        }

        // -----------------------------------------
        // 3. Validate and find associated report
        // -----------------------------------------

        let reportId = null;
        let normalizedPublicId = null;

        // Public report ID remains optional to preserve
        // the existing endpoint's behavior.
        if (rawPublicId !== null) {
            if (typeof rawPublicId !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid public report ID."
                });
            }

            normalizedPublicId = rawPublicId.trim();

            if (!UUID_PATTERN.test(normalizedPublicId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid public report ID."
                });
            }

            const reportResult = await pool.query(
                `
                SELECT id
                FROM optimization_reports
                WHERE public_id = $1::uuid
                  AND (
                      expires_at IS NULL
                      OR expires_at > NOW()
                  )
                LIMIT 1
                `,
                [normalizedPublicId]
            );

            if (reportResult.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Associated report was not found or has expired."
                });
            }

            reportId = reportResult.rows[0].id;
        }

        // -----------------------------------------
        // 4. Save lead in PostgreSQL
        // -----------------------------------------

        const result = await pool.query(
            `
            INSERT INTO leads (
                email,
                company,
                role,
                spend_band,
                report_id
            )
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id, created_at
            `,
            [
                normalizedEmail,
                normalizedCompany,
                normalizedRole,
                normalizedSpendBand,
                reportId
            ]
        );

        const savedLead = result.rows[0];

        // -----------------------------------------
        // 5. Send report email
        // -----------------------------------------

        let emailDelivery = {
            sent: false,
            reason: "no_report_associated"
        };

        if (normalizedPublicId) {
            try {
                const emailResult = await sendReportEmail({
                    email: normalizedEmail,
                    publicId: normalizedPublicId
                });

                emailDelivery =
                    emailResult && typeof emailResult === "object"
                        ? emailResult
                        : {
                            sent: false,
                            reason: "invalid_email_service_response"
                        };

            } catch (emailError) {
                console.error(
                    "Report email delivery failed:",
                    emailError.message
                );

                emailDelivery = {
                    sent: false,
                    reason: "email_delivery_failed"
                };
            }
        }

        // -----------------------------------------
        // 6. Send successful response
        // -----------------------------------------

        return res.status(201).json({
            success: true,
            message: "Lead information saved successfully.",
            data: {
                leadId: savedLead.id,
                createdAt: savedLead.created_at,
                emailDelivery
            }
        });

    } catch (error) {
        console.error(
            "Lead capture error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to save lead information."
        });
    }
});

module.exports = router;
