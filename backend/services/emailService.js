
const pool = require("../config/db");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Escape dynamic values before inserting them into HTML.
function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Format monetary values.
function formatCurrency(value) {
    const amount = Number(value);

    if (!Number.isFinite(amount)) {
        return "$0.00";
    }

    return `$${amount.toFixed(2)}`;
}

// Retrieve the exact saved report from PostgreSQL.
async function getReportByPublicId(publicId) {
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

    if (result.rows.length === 0) {
        return null;
    }

    let reportData = result.rows[0].report_data;

    // PostgreSQL JSONB normally returns an object.
    // Handle a string defensively as well.
    if (typeof reportData === "string") {
        reportData = JSON.parse(reportData);
    }

    if (
        !reportData ||
        typeof reportData !== "object" ||
        Array.isArray(reportData)
    ) {
        throw new Error("Stored report data is invalid.");
    }

    return {
        publicId: result.rows[0].public_id,
        createdAt: result.rows[0].created_at,
        report: reportData
    };
}

// Build a readable email report summary.
function buildReportEmailHtml(report, shareUrl) {
    const currentCost = formatCurrency(
        report.currentMonthlyCost
    );

    const optimizedCost = formatCurrency(
        report.optimizedMonthlyCost
    );

    const monthlySavings = formatCurrency(
        report.monthlySavings
    );

    const annualSavings = formatCurrency(
        report.annualSavings
    );

    const savingsPercentage = Number(
        report.savingsPercentage || 0
    );

    const safeSavingsPercentage =
        Number.isFinite(savingsPercentage)
            ? `${savingsPercentage.toFixed(2)}%`
            : "0.00%";

    const isPartial = report.hasFailures === true;

    const workloadSummary = Array.isArray(report.workloads)
        ? `
            <h3>Workload Summary</h3>
            <p>
                Total workloads:
                ${Number(report.totalWorkloads) || 0}
            </p>
            <p>
                Successfully calculated:
                ${Number(report.successfulWorkloads) || 0}
            </p>
            <p>
                Failed workloads:
                ${Number(report.failedWorkloads) || 0}
            </p>
        `
        : "";

    return `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <title>Your LLM Cost Optimization Report</title>
        </head>

        <body style="
            margin: 0;
            padding: 24px;
            background-color: #f4f6f9;
            font-family: Arial, sans-serif;
            color: #1f2937;
        ">

            <div style="
                max-width: 600px;
                margin: 0 auto;
                padding: 30px;
                background-color: #ffffff;
                border-radius: 10px;
            ">

                <h2 style="color: #111827;">
                    Your optimization report is ready!
                </h2>

                <p>
                    Thank you for using LLM Cost Optimizer.
                    Here is a summary of your estimated savings.
                </p>

                ${
                    isPartial
                        ? `
                            <p style="
                                padding: 12px;
                                background: #fff7ed;
                                color: #9a3412;
                            ">
                                Partial results: savings below cover
                                successfully calculated workloads only.
                            </p>
                        `
                        : ""
                }

                <table style="
                    width: 100%;
                    border-collapse: collapse;
                    margin-top: 20px;
                ">

                    <tr>
                        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
                            Current monthly cost
                        </td>
                        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">
                            <strong>${currentCost}</strong>
                        </td>
                    </tr>

                    <tr>
                        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
                            Optimized monthly cost
                        </td>
                        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">
                            <strong>${optimizedCost}</strong>
                        </td>
                    </tr>

                    <tr>
                        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
                            Estimated monthly savings
                        </td>
                        <td style="
                            padding: 12px;
                            border-bottom: 1px solid #e5e7eb;
                            text-align: right;
                            color: #059669;
                        ">
                            <strong>${monthlySavings}</strong>
                        </td>
                    </tr>

                    <tr>
                        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
                            Estimated annual savings
                        </td>
                        <td style="
                            padding: 12px;
                            border-bottom: 1px solid #e5e7eb;
                            text-align: right;
                            color: #059669;
                        ">
                            <strong>${annualSavings}</strong>
                        </td>
                    </tr>

                    <tr>
                        <td style="padding: 12px;">
                            Savings percentage
                        </td>
                        <td style="padding: 12px; text-align: right;">
                            <strong>${safeSavingsPercentage}</strong>
                        </td>
                    </tr>

                </table>

                ${workloadSummary}

                <div style="margin-top: 30px; text-align: center;">
                    <a
                        href="${escapeHtml(shareUrl)}"
                        style="
                            display: inline-block;
                            padding: 14px 24px;
                            background-color: #2563eb;
                            color: #ffffff;
                            text-decoration: none;
                            border-radius: 6px;
                            font-weight: bold;
                        "
                    >
                        View Full Optimization Report
                    </a>
                </div>

                <p style="
                    margin-top: 30px;
                    font-size: 13px;
                    color: #6b7280;
                ">
                    This report contains estimates based on the
                    workload and pricing information submitted.
                </p>

                <p style="
                    font-size: 13px;
                    color: #6b7280;
                ">
                    Regards,<br>
                    LLM Cost Optimizer Team
                </p>

            </div>
        </body>
        </html>
    `;
}

// Plain-text alternative for email clients.
function buildReportEmailText(report, shareUrl) {
    const isPartial = report.hasFailures === true;

    return `
Your LLM Cost Optimization Report is ready!

${isPartial ? "PARTIAL RESULTS: Savings cover successfully calculated workloads only.\n\n" : ""}

Current monthly cost: ${formatCurrency(report.currentMonthlyCost)}
Optimized monthly cost: ${formatCurrency(report.optimizedMonthlyCost)}
Estimated monthly savings: ${formatCurrency(report.monthlySavings)}
Estimated annual savings: ${formatCurrency(report.annualSavings)}
Savings percentage: ${Number(report.savingsPercentage || 0).toFixed(2)}%

${Array.isArray(report.workloads)
    ? `
Total workloads: ${Number(report.totalWorkloads) || 0}
Successfully calculated: ${Number(report.successfulWorkloads) || 0}
Failed workloads: ${Number(report.failedWorkloads) || 0}
`
    : ""}

View your full report:
${shareUrl}

Regards,
LLM Cost Optimizer Team
    `.trim();
}

// Send the report email using Resend.
async function sendReportEmail({ email, publicId }) {
    // -----------------------------------------
    // 1. Validate input
    // -----------------------------------------

    if (
        typeof email !== "string" ||
        !EMAIL_PATTERN.test(email.trim())
    ) {
        throw new Error("Invalid recipient email address.");
    }

    if (
        typeof publicId !== "string" ||
        !UUID_PATTERN.test(publicId.trim())
    ) {
        throw new Error("Invalid public report ID.");
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPublicId = publicId.trim();

    // -----------------------------------------
    // 2. Check email configuration
    // -----------------------------------------

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM;

    // Email is optional. Lead capture must still work.
    if (!apiKey || !from) {
        return {
            sent: false,
            reason: "email_provider_not_configured"
        };
    }

    // -----------------------------------------
    // 3. Retrieve saved report
    // -----------------------------------------

    const savedReport =
        await getReportByPublicId(normalizedPublicId);

    if (!savedReport) {
        return {
            sent: false,
            reason: "report_not_found_or_expired"
        };
    }

    const report = savedReport.report;

    // -----------------------------------------
    // 4. Build share URL
    // -----------------------------------------

    const baseUrl = (
        process.env.PUBLIC_API_URL || "http://localhost:5000"
    ).replace(/\/$/, "");

    const shareUrl =
        `${baseUrl}/api/reports/share/${encodeURIComponent(normalizedPublicId)}`;

    // -----------------------------------------
    // 5. Prepare email content
    // -----------------------------------------

    const html = buildReportEmailHtml(
        report,
        shareUrl
    );

    const text = buildReportEmailText(
        report,
        shareUrl
    );

    // -----------------------------------------
    // 6. Send email using Resend
    // -----------------------------------------

    const response = await fetch(
        "https://api.resend.com/emails",
        {
            method: "POST",

            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                from,
                to: [normalizedEmail],
                subject: "Your LLM Cost Optimizer Report",
                html,
                text
            })
        }
    );

    if (!response.ok) {
        // Avoid logging or returning sensitive provider response details.
        const status = response.status;

        throw new Error(
            `Resend email request failed with status ${status}.`
        );
    }

    const resendResult = await response.json();

    return {
        sent: true,
        provider: "resend",
        messageId: resendResult.id || null
    };
}

module.exports = {
    sendReportEmail
};
