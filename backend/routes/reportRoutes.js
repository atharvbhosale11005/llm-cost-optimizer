const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const {
    optimizeWorkload
} = require("../cost-engine/optimizationService");

const MAX_WORKLOAD_LINES = 20;

const SUPPORTED_TASK_TYPES = [
    "chat",
    "classification_extraction",
    "summarisation",
    "code_generation",
    "rag_qa",
    "agentic"
];

const SUPPORTED_QUALITY_REQUIREMENTS = [
    "must_stay_frontier",
    "good_enough",
    "cheapest_that_works"
];

// Validate UUID format.
function isValidUUID(value) {
    const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    return typeof value === "string" &&
        uuidPattern.test(value);
}

// Escape HTML to prevent HTML injection.
function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function roundCost(value) {
    return Number(value.toFixed(6));
}

// Get public API base URL.
function getBaseUrl(req) {
    const configuredUrl = process.env.PUBLIC_API_URL;

    if (configuredUrl) {
        return configuredUrl.replace(/\/$/, "");
    }

    return `${req.protocol}://${req.get("host")}`;
}

// Safely get a workload name, including for malformed input.
function getWorkloadName(line, index) {
    if (
        line &&
        typeof line === "object" &&
        !Array.isArray(line) &&
        typeof line.name === "string" &&
        line.name.trim().length > 0
    ) {
        return line.name.trim();
    }

    return `Workload ${index + 1}`;
}

// Validate an individual workload line.
function validateWorkloadLine(line, index) {
    if (
        !line ||
        typeof line !== "object" ||
        Array.isArray(line)
    ) {
        return `Workload line ${index + 1} must be an object.`;
    }

    const {
        currentModelId,
        workload,
        taskType,
        qualityRequirement,
        routingShare = 0,
        batchShare = 0,
        cacheOptions = null,
        pricingOptions = {}
    } = line;

    if (
        !currentModelId ||
        !workload ||
        !taskType ||
        !qualityRequirement
    ) {
        return `Required workload details are missing in line ${index + 1}.`;
    }

    if (
        typeof workload !== "object" ||
        Array.isArray(workload)
    ) {
        return `Invalid workload object in line ${index + 1}.`;
    }

    const {
        requestsPerMonth,
        inputTokensPerRequest,
        outputTokensPerRequest
    } = workload;

    if (
        !Number.isInteger(requestsPerMonth) ||
        requestsPerMonth < 0 ||
        !Number.isFinite(inputTokensPerRequest) ||
        inputTokensPerRequest < 0 ||
        !Number.isFinite(outputTokensPerRequest) ||
        outputTokensPerRequest < 0
    ) {
        return `Invalid workload values in line ${index + 1}.`;
    }

    if (!SUPPORTED_TASK_TYPES.includes(taskType)) {
        return `Unsupported task type in line ${index + 1}.`;
    }

    if (
        !SUPPORTED_QUALITY_REQUIREMENTS.includes(
            qualityRequirement
        )
    ) {
        return `Invalid quality requirement in line ${index + 1}.`;
    }

    if (
        !Number.isFinite(routingShare) ||
        routingShare < 0 ||
        routingShare > 1 ||
        !Number.isFinite(batchShare) ||
        batchShare < 0 ||
        batchShare > 1 ||
        routingShare + batchShare > 1
    ) {
        return `Invalid routing or batch share in line ${index + 1}.`;
    }

    if (
        cacheOptions !== null &&
        (
            typeof cacheOptions !== "object" ||
            Array.isArray(cacheOptions)
        )
    ) {
        return `Invalid cache options in line ${index + 1}.`;
    }

    if (
        !pricingOptions ||
        typeof pricingOptions !== "object" ||
        Array.isArray(pricingOptions)
    ) {
        return `Invalid pricing options in line ${index + 1}.`;
    }

    if (
        line.name !== undefined &&
        (
            typeof line.name !== "string" ||
            line.name.trim().length === 0 ||
            line.name.length > 100
        )
    ) {
        return `Invalid workload name in line ${index + 1}.`;
    }

    return null;
}

// Calculate one workload.
async function calculateOneWorkload(line, bodyPricingOptions = {}) {
    return optimizeWorkload({
        currentModelId: line.currentModelId,
        workload: line.workload,
        taskType: line.taskType,
        qualityRequirement: line.qualityRequirement,
        routingShare: line.routingShare ?? 0,
        batchShare: line.batchShare ?? 0,
        cacheOptions: line.cacheOptions ?? null,
        pricingOptions:
            line.pricingOptions !== undefined
                ? line.pricingOptions
                : bodyPricingOptions
    });
}

// Sum optimization breakdowns from successful reports.
function sumBreakdown(reports) {
    const totals = {
        modelDowngradeSavings: 0,
        routingSavings: 0,
        batchSavings: 0,
        cachingSavings: 0,
        optimizationSavings: 0,
        preDiscountCost: 0,
        meterlineDiscount: 0
    };

    for (const report of reports) {
        const breakdown =
            report.optimizationBreakdown || {};

        for (const key of Object.keys(totals)) {
            const value = Number(breakdown[key] || 0);

            if (!Number.isFinite(value)) {
                throw new Error(
                    `Invalid optimization breakdown value: ${key}.`
                );
            }

            totals[key] += value;
        }
    }

    for (const key of Object.keys(totals)) {
        totals[key] = roundCost(totals[key]);
    }

    return totals;
}

// Build aggregate report data from successful workload results.
function buildMultipleWorkloadReport(
    successfulWorkloads,
    failedWorkloads,
    totalWorkloads
) {
    const currentMonthlyCost = successfulWorkloads.reduce(
        (total, item) => total + item.currentMonthlyCost,
        0
    );

    const optimizedMonthlyCost = successfulWorkloads.reduce(
        (total, item) => total + item.optimizedMonthlyCost,
        0
    );

    const optimizationSavings = successfulWorkloads.reduce(
        (total, item) => total + item.optimizationSavings,
        0
    );

    const meterlineDiscount = successfulWorkloads.reduce(
        (total, item) => total + item.meterlineDiscount,
        0
    );

    const monthlySavings =
        optimizationSavings + meterlineDiscount;

    const annualSavings = monthlySavings * 12;

    const savingsPercentage = currentMonthlyCost > 0
        ? (monthlySavings / currentMonthlyCost) * 100
        : 0;

    return {
        totalWorkloads,
        successfulWorkloads: successfulWorkloads.length,
        failedWorkloads: failedWorkloads.length,
        hasFailures: failedWorkloads.length > 0,

        // These totals cover successful workloads only.
        savingsCoverage: "successful_workloads_only",

        currentMonthlyCost: roundCost(currentMonthlyCost),
        optimizedMonthlyCost: roundCost(optimizedMonthlyCost),
        optimizationSavings: roundCost(optimizationSavings),
        meterlineDiscount: roundCost(meterlineDiscount),
        monthlySavings: roundCost(monthlySavings),
        annualSavings: roundCost(annualSavings),
        savingsPercentage: roundCost(savingsPercentage),

        optimizationBreakdown:
            sumBreakdown(successfulWorkloads),

        workloads: successfulWorkloads,
        errors: failedWorkloads
    };
}

// Get an existing, non-expired report.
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
// Supports single and multiple workloads.
// =====================================================

router.post("/", async (req, res) => {
    try {
        const body = req.body || {};
        const isMultipleWorkloads =
            Array.isArray(body.workloads);

        let publicReport;

        if (!isMultipleWorkloads) {
            const validationError =
                validateWorkloadLine(body, 0);

            if (validationError) {
                return res.status(400).json({
                    success: false,
                    message: validationError
                });
            }

            const report = await calculateOneWorkload(
                body,
                body.pricingOptions ?? {}
            );

            // Preserve the existing single-report structure.
            publicReport = {
                currentModelId: report.currentModelId,
                taskType: report.taskType,
                qualityRequirement: report.qualityRequirement,
                currentMonthlyCost: report.currentMonthlyCost,
                optimizedMonthlyCost: report.optimizedMonthlyCost,
                optimizationSavings: report.optimizationSavings,
                meterlineDiscount: report.meterlineDiscount,
                monthlySavings: report.monthlySavings,
                annualSavings: report.annualSavings,
                savingsPercentage: report.savingsPercentage,
                selectedRoutingModel: report.selectedRoutingModel,
                recommendations: report.recommendations,
                optimizationBreakdown: report.optimizationBreakdown,
                trafficAllocation: report.trafficAllocation,
                createdAt: new Date().toISOString()
            };
        } else {
            const workloadLines = body.workloads;

            if (
                workloadLines.length === 0 ||
                workloadLines.length > MAX_WORKLOAD_LINES
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        `Provide between 1 and ${MAX_WORKLOAD_LINES} workload lines.`
                });
            }

            // Run each line independently.
            const results = await Promise.allSettled(
                workloadLines.map((line, index) => {
                    const validationError =
                        validateWorkloadLine(line, index);

                    if (validationError) {
                        return Promise.reject(
                            new Error(validationError)
                        );
                    }

                    return calculateOneWorkload(
                        line,
                        body.pricingOptions ?? {}
                    );
                })
            );

            const successfulWorkloads = [];
            const failedWorkloads = [];

            results.forEach((result, index) => {
                const line = workloadLines[index];

                if (result.status === "fulfilled") {
                    successfulWorkloads.push({
                        lineNumber: index + 1,
                        workloadName: getWorkloadName(line, index),
                        ...result.value
                    });
                } else {
                    // Return input-validation details, but do not expose
                    // internal optimizer/database exception messages publicly.
                    const validationError =
                        validateWorkloadLine(line, index);

                    failedWorkloads.push({
                        lineNumber: index + 1,
                        workloadName: getWorkloadName(line, index),
                        message: validationError ||
                            "Unable to calculate this workload. Please review the inputs and try again."
                    });
                }
            });

            if (successfulWorkloads.length === 0) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Unable to calculate any workload. Please review the errors.",
                    data: {
                        totalWorkloads: workloadLines.length,
                        successfulWorkloads: 0,
                        failedWorkloads: failedWorkloads.length,
                        hasFailures: true,
                        errors: failedWorkloads
                    }
                });
            }

            publicReport = {
                ...buildMultipleWorkloadReport(
                    successfulWorkloads,
                    failedWorkloads,
                    workloadLines.length
                ),
                createdAt: new Date().toISOString()
            };
        }

        // Store the report in the existing JSONB column.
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
            message:
                publicReport.hasFailures
                    ? "Partial optimization report saved successfully. Some workloads could not be calculated."
                    : "Optimization report saved successfully.",

            data: {
                publicId: savedReport.public_id,
                shareUrl:
                    `${baseUrl}/api/reports/share/${savedReport.public_id}`,
                reportApiUrl:
                    `${baseUrl}/api/reports/${savedReport.public_id}`,
                ogImageUrl:
                    `${baseUrl}/api/reports/og/${savedReport.public_id}.svg`,
                createdAt: savedReport.created_at,
                report: publicReport
            }
        });

    } catch (error) {
        console.error(
            "Report creation error:",
            error.message
        );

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

        const reportRecord =
            await findPublicReport(publicId);

        if (!reportRecord) {
            return res.status(404).send(
                "Report not found or expired."
            );
        }

        const report = reportRecord.report_data;

        const monthlySavings =
            Number(report.monthlySavings || 0);

        const annualSavings =
            Number(report.annualSavings || 0);

        if (
            !Number.isFinite(monthlySavings) ||
            !Number.isFinite(annualSavings)
        ) {
            return res.status(500).send(
                "Invalid report savings data."
            );
        }

        const isPartial =
            report.hasFailures === true;

        const savingsLabel = isPartial
            ? "Estimated savings on successful workloads only"
            : "Estimated monthly savings";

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
                  font-size="30"
                  font-family="Arial, sans-serif">
                ${escapeHtml(savingsLabel)}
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

        res.setHeader(
            "Content-Type",
            "image/svg+xml; charset=utf-8"
        );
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

        const reportRecord =
            await findPublicReport(publicId);

        if (!reportRecord) {
            return res.status(404).send(
                "Report not found or expired."
            );
        }

        const report = reportRecord.report_data;

        const monthlySavings =
            Number(report.monthlySavings || 0);

        const annualSavings =
            Number(report.annualSavings || 0);

        if (
            !Number.isFinite(monthlySavings) ||
            !Number.isFinite(annualSavings)
        ) {
            return res.status(500).send(
                "Invalid report savings data."
            );
        }

        const baseUrl = getBaseUrl(req);

        const pageUrl =
            `${baseUrl}/api/reports/share/${publicId}`;

        const imageUrl =
            `${baseUrl}/api/reports/og/${publicId}.svg`;

        const reportApiUrl =
            `${baseUrl}/api/reports/${publicId}`;

        const monthlySavingsText =
            monthlySavings.toFixed(2);

        const annualSavingsText =
            annualSavings.toFixed(2);

        const isPartial =
            report.hasFailures === true;

        const description = isPartial
            ? `Estimated monthly savings on ${report.successfulWorkloads} successful workloads: $${monthlySavingsText}. Some workloads could not be calculated.`
            : `Estimated monthly LLM cost savings: $${monthlySavingsText}.`;

        const safeDescription =
            escapeHtml(description);

        const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">

    <meta name="viewport"
          content="width=device-width, initial-scale=1">

    <title>LLM Cost Optimization Report</title>

    <meta name="description"
          content="${safeDescription}">

    <meta name="robots" content="noindex, nofollow">

    <meta property="og:type" content="website">
    <meta property="og:title"
          content="LLM Cost Optimization Report">

    <meta property="og:description"
          content="${safeDescription}">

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
          content="${safeDescription}">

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

        ${
            isPartial
                ? `<p role="status">
                    Partial results: savings cover
                    ${Number(report.successfulWorkloads) || 0}
                    successfully calculated workloads.
                    ${Number(report.failedWorkloads) || 0}
                    workloads could not be calculated.
                   </p>`
                : ""
        }

        <p>
            <a href="${escapeHtml(reportApiUrl)}">
                View report data
            </a>
        </p>
    </main>
</body>
</html>`;

        res.setHeader(
            "Content-Type",
            "text/html; charset=utf-8"
        );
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

        const report =
            await findPublicReport(publicId);

        if (!report) {
            return res.status(404).json({
                success: false,
                message: "Report not found or expired."
            });
        }

        res.setHeader(
            "X-Robots-Tag",
            "noindex, nofollow"
        );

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