
const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const { sendReportEmail } = require("../services/emailService");

// POST /api/leads
router.post("/", async (req, res) => {
    try {
        const {
            email,
            company = null,
            role = null,
            spendBand = null
        } = req.body || {};

        // Support camelCase and snake_case
        const rawPublicId =
            req.body?.publicId ?? req.body?.public_id ?? null;

        // Validate email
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

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address."
            });
        }

        // Validate optional fields
        if (
            (company !== null &&
                (typeof company !== "string" || company.trim().length > 255)) ||
            (role !== null &&
                (typeof role !== "string" || role.trim().length > 100)) ||
            (spendBand !== null &&
                (typeof spendBand !== "string" || spendBand.trim().length > 100))
        ) {
            return res.status(400).json({
                success: false,
                message: "One or more optional lead fields are invalid."
            });
        }

        let reportId = null;
        let normalizedPublicId = null;

        // Validate and find associated public report
        if (rawPublicId !== null) {
            if (typeof rawPublicId !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid public report ID."
                });
            }

            normalizedPublicId = rawPublicId.trim();

            const uuidPattern =
                /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

            if (!uuidPattern.test(normalizedPublicId)) {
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

        // Save lead in PostgreSQL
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
                company?.trim() || null,
                role?.trim() || null,
                spendBand?.trim() || null,
                reportId
            ]
        );

        // Optional email delivery
        let emailDelivery = {
            sent: false,
            reason: "no_report_associated"
        };

        if (normalizedPublicId) {
            try {
                emailDelivery = await sendReportEmail({
                    email: normalizedEmail,
                    publicId: normalizedPublicId
                });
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

        // Successful response
        return res.status(201).json({
            success: true,
            message: "Lead information saved successfully.",
            data: {
                leadId: result.rows[0].id,
                createdAt: result.rows[0].created_at,
                emailDelivery
            }
        });

    } catch (error) {
        console.error("Lead capture error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to save lead information."
        });
    }
});

module.exports = router;
