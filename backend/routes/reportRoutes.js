
const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const { optimizeWorkload } = require("../cost-engine/optimizationService");

// Validate UUID format
function isValidUUID(value) {
    const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    return typeof value === "string" && uuidPattern.test(value);
}

// Escape HTML to prevent HTML injection
function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Get public API base URL
function getBaseUrl(req) {
    const configuredUrl = process.env.PUBLIC_API_URL;

    if (configuredUrl) {
        return configuredUrl.replace(/\/$/, "");
    }

    return `${req.protocol}://${req.get("host")}`;
}

// Get an existing, non-expired report
async function findPublicReport(publicId) {
    const result = await pool.query(
        `
        SELECT public_id, report_data, created_at
        FROM optimization_reports
        WHERE public_id = $1::uuid
          AND (
              expires_at IS NULL
              OR expires_at > NOW()
          )
        LIMIT 1
        `,
        [publicId]
    );

    return result.rows[0] || null;
}

// =====================================================
// POST /api/reports
// Calculate and save an optimization report.
// =====================================================

router.post("/", async (req, res) => {
    try {
        const {
            currentModelId,
            workload,
            taskType,
            qualityRequirement,
            routingShare = 0,
            batchShare = 0,
            cacheOptions = null,
            pricingOptions = {}
        } = req.body || {};

        if (
            !currentModelId ||
            !workload ||
            !taskType ||
            !qualityRequirement
        ) {
            return res.status(400).json({
                success: false,
                message: "Required workload details are missing."
            });
        }

        const report = await optimizeWorkload({
            currentModelId,
            workload,
            taskType,
            qualityRequirement,
            routingShare,
            batchShare,
            cacheOptions,
            pricingOptions
        });

        // Store only public-safe report information.
        const publicReport = {
            currentModelId: report.currentModelId,
            taskType: report.taskType,
            qualityRequirement: report.qualityRequirement,
            currentMonthlyCost: report.currentMonthlyCost,
            optimizedMonthlyCost: report.optimizedMonthlyCost,
            monthlySavings: report.monthlySavings,
            annualSavings: report.annualSavings,
            savingsPercentage: report.savingsPercentage,
            selectedRoutingModel: report.selectedRoutingModel,
            recommendations: report.recommendations,
            optimizationBreakdown: report.optimizationBreakdown,
            trafficAllocation: report.trafficAllocation,
            createdAt: new Date().toISOString()
        };

        const result = await pool.query(
            `
            INSERT INTO optimization_reports (report_data)
            VALUES ($1::jsonb)
            RETURNING id, public_id, created_at
            `,
            [JSON.stringify(publicReport)]
        );

        const savedReport = result.rows[0];

        const baseUrl = getBaseUrl(req);

        return res.status(201).json({
            success: true,
            message: "Optimization report saved successfully.",
            data: {
                publicId: savedReport.public_id,
                shareUrl: `${baseUrl}/api/reports/share/${savedReport.public_id}`,
                reportApiUrl: `${baseUrl}/api/reports/${savedReport.public_id}`,
                ogImageUrl: `${baseUrl}/api/reports/og/${savedReport.public_id}.svg`,
                createdAt: savedReport.created_at,
                report: publicReport
            }
        });

    } catch (error) {
        console.error("Report creation error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create optimization report."
        });
    }
});

// =====================================================
// GET /api/reports/og/:publicId.svg
// Dynamically generate social sharing image.
// =====================================================

router.get("/og/:publicId.svg", async (req, res) => {
    try {
        const { publicId } = req.params;

        if (!isValidUUID(publicId)) {
            return res.status(400).send("Invalid report ID.");
        }

        const reportRecord = await findPublicReport(publicId);

        if (!reportRecord) {
            return res.status(404).send("Report not found or expired.");
        }

        const report = reportRecord.report_data;

        const monthlySavings = Number(report.monthlySavings || 0);
        const annualSavings = Number(report.annualSavings || 0);

        if (
            !Number.isFinite(monthlySavings) ||
            !Number.isFinite(annualSavings)
        ) {
            return res.status(500).send("Invalid report savings data.");
        }

        const svg = `
        <svg xmlns="http://www.w3.org/2000/svg"
             width="1200"
             height="630"
             viewBox="0 0 1200 630">

            <rect width="1200" height="630" fill="#111827"/>

            <text x="80" y="125"
                  fill="#ffffff"
                  font-size="48"
                  font-family="Arial, sans-serif"
                  font-weight="bold">
                LLM Cost Optimizer
            </text>

            <text x="80" y="235"
                  fill="#9ca3af"
                  font-size="32"
                  font-family="Arial, sans-serif">
                Estimated monthly savings
            </text>

            <text x="80" y="350"
                  fill="#34d399"
                  font-size="82"
                  font-family="Arial, sans-serif"
                  font-weight="bold">
                $${monthlySavings.toFixed(2)}
            </text>

            <text x="80" y="445"
                  fill="#ffffff"
                  font-size="34"
                  font-family="Arial, sans-serif">
                Annual savings: $${annualSavings.toFixed(2)}
            </text>

            <text x="80" y="555"
                  fill="#9ca3af"
                  font-size="25"
                  font-family="Arial, sans-serif">
                Optimize your LLM spending
            </text>
        </svg>`;

        res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
        res.setHeader("Cache-Control", "public, max-age=300");
        res.setHeader("X-Content-Type-Options", "nosniff");

        return res.status(200).send(svg);

    } catch (error) {
        console.error("OG image error:", error.message);

        return res.status(500).send(
            "Unable to generate report image."
        );
    }
});

// =====================================================
// GET /api/reports/share/:publicId
// Public HTML page with OG and Twitter metadata.
// =====================================================

router.get("/share/:publicId", async (req, res) => {
    try {
        const { publicId } = req.params;

        if (!isValidUUID(publicId)) {
            return res.status(400).send("Invalid report ID.");
        }

        const reportRecord = await findPublicReport(publicId);

        if (!reportRecord) {
            return res.status(404).send("Report not found or expired.");
        }

        const report = reportRecord.report_data;

        const monthlySavings = Number(report.monthlySavings || 0);
        const annualSavings = Number(report.annualSavings || 0);

        if (
            !Number.isFinite(monthlySavings) ||
            !Number.isFinite(annualSavings)
        ) {
            return res.status(500).send("Invalid report savings data.");
        }

        const baseUrl = getBaseUrl(req);

        const pageUrl =
            `${baseUrl}/api/reports/share/${publicId}`;

        const imageUrl =
            `${baseUrl}/api/reports/og/${publicId}.svg`;

        const reportApiUrl =
            `${baseUrl}/api/reports/${publicId}`;

        const monthlySavingsText = monthlySavings.toFixed(2);
        const annualSavingsText = annualSavings.toFixed(2);

        const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">

    <meta name="viewport"
          content="width=device-width, initial-scale=1">

    <title>LLM Cost Optimization Report</title>

    <meta name="description"
          content="Estimated monthly LLM cost savings: $${monthlySavingsText}.">

    <meta name="robots" content="noindex, nofollow">

    <meta property="og:type" content="website">
    <meta property="og:title"
          content="LLM Cost Optimization Report">

    <meta property="og:description"
          content="Estimated monthly savings: $${monthlySavingsText}">

    <meta property="og:url"
          content="${escapeHtml(pageUrl)}">

    <meta property="og:image"
          content="${escapeHtml(imageUrl)}">

    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:type" content="image/svg+xml">

    <meta name="twitter:card"
          content="summary_large_image">

    <meta name="twitter:title"
          content="LLM Cost Optimization Report">

    <meta name="twitter:description"
          content="Estimated monthly savings: $${monthlySavingsText}">

    <meta name="twitter:image"
          content="${escapeHtml(imageUrl)}">
</head>

<body>
    <main>
        <h1>LLM Cost Optimization Report</h1>

        <h2>Estimated savings</h2>

        <p>
            Monthly savings:
            <strong>$${monthlySavingsText}</strong>
        </p>

        <p>
            Annual savings:
            <strong>$${annualSavingsText}</strong>
        </p>

        <p>
            <a href="${escapeHtml(reportApiUrl)}">
                View report data
            </a>
        </p>
    </main>
</body>
</html>`;

        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("X-Robots-Tag", "noindex, nofollow");
        res.setHeader("X-Content-Type-Options", "nosniff");

        return res.status(200).send(html);

    } catch (error) {
        console.error("Share page error:", error.message);

        return res.status(500).send(
            "Unable to display report."
        );
    }
});

// =====================================================
// GET /api/reports/:publicId
// Retrieve public-safe report data.
// =====================================================

router.get("/:publicId", async (req, res) => {
    try {
        const { publicId } = req.params;

        if (!isValidUUID(publicId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid report ID."
            });
        }

        const report = await findPublicReport(publicId);

        if (!report) {
            return res.status(404).json({
                success: false,
                message: "Report not found or expired."
            });
        }

        res.setHeader("X-Robots-Tag", "noindex, nofollow");

        return res.status(200).json({
            success: true,
            data: {
                publicId: report.public_id,
                createdAt: report.created_at,
                report: report.report_data
            }
        });

    } catch (error) {
        console.error(
            "Public report retrieval error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve report."
        });
    }
});

module.exports = router;
