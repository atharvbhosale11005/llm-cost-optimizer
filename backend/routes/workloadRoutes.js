
const express = require("express");
const router = express.Router();

const {
    optimizeWorkload
} = require("../cost-engine/optimizationService");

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

const MAX_WORKLOAD_LINES = 20;

function validateWorkloadLine(line, index) {
    if (!line || typeof line !== "object" || Array.isArray(line)) {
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

    if (!currentModelId || !workload || !taskType || !qualityRequirement) {
        return `Required fields are missing in workload line ${index + 1}.`;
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
        return `Unsupported task type in workload line ${index + 1}.`;
    }

    if (!SUPPORTED_QUALITY_REQUIREMENTS.includes(qualityRequirement)) {
        return `Invalid quality requirement in workload line ${index + 1}.`;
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
        return `Invalid routing or batch share in workload line ${index + 1}.`;
    }

    if (
        cacheOptions !== null &&
        (
            typeof cacheOptions !== "object" ||
            Array.isArray(cacheOptions)
        )
    ) {
        return `Invalid cache options in workload line ${index + 1}.`;
    }

    if (
        !pricingOptions ||
        typeof pricingOptions !== "object" ||
        Array.isArray(pricingOptions)
    ) {
        return `Invalid pricing options in workload line ${index + 1}.`;
    }

    return null;
}

function sumBreakdown(reports) {
    const totals = {
        modelDowngradeSavings: 0,
        routingSavings: 0,
        batchSavings: 0,
        cachingSavings: 0,
        meterlineDiscount: 0,
        preDiscountCost: 0
    };

    for (const report of reports) {
        for (const key of Object.keys(totals)) {
            const value = Number(report.optimizationBreakdown?.[key] || 0);

            if (Number.isFinite(value)) {
                totals[key] += value;
            }
        }
    }

    return totals;
}

router.post("/calculate", async (req, res) => {
    try {
        const body = req.body || {};

        // Support both the existing single-workload format
        // and the new multiple-workload format.
        let workloadLines;

        if (Array.isArray(body.workloads)) {
            workloadLines = body.workloads;

            if (
                workloadLines.length === 0 ||
                workloadLines.length > MAX_WORKLOAD_LINES
            ) {
                return res.status(400).json({
                    success: false,
                    message: `Provide between 1 and ${MAX_WORKLOAD_LINES} workload lines.`
                });
            }
        } else {
            workloadLines = [body];
        }

        // Validate every line before performing calculations.
        for (let i = 0; i < workloadLines.length; i++) {
            const error = validateWorkloadLine(
                workloadLines[i],
                i
            );

            if (error) {
                return res.status(400).json({
                    success: false,
                    message: error
                });
            }
        }

        // Calculate each workload independently.
        const reports = await Promise.all(
            workloadLines.map((line) =>
                optimizeWorkload({
                    currentModelId: line.currentModelId,
                    workload: line.workload,
                    taskType: line.taskType,
                    qualityRequirement: line.qualityRequirement,
                    routingShare: line.routingShare ?? 0,
                    batchShare: line.batchShare ?? 0,
                    cacheOptions: line.cacheOptions ?? null,
                    pricingOptions: line.pricingOptions ?? body.pricingOptions ?? {}
                })
            )
        );

        // Preserve the existing response format for one workload.
        if (!Array.isArray(body.workloads)) {
            return res.status(200).json({
                success: true,
                message: "Workload optimization calculated successfully.",
                data: reports[0]
            });
        }

        // Calculate combined totals for multiple workloads.
        const currentMonthlyCost = reports.reduce(
            (total, report) => total + report.currentMonthlyCost,
            0
        );

        const optimizedMonthlyCost = reports.reduce(
            (total, report) => total + report.optimizedMonthlyCost,
            0
        );

        const monthlySavings = currentMonthlyCost - optimizedMonthlyCost;

        const annualSavings = monthlySavings * 12;

        const savingsPercentage = currentMonthlyCost > 0
            ? (monthlySavings / currentMonthlyCost) * 100
            : 0;

        return res.status(200).json({
            success: true,
            message: "Multiple workload optimizations calculated successfully.",
            data: {
                totalWorkloads: reports.length,

                currentMonthlyCost,
                optimizedMonthlyCost,
                monthlySavings,
                annualSavings,
                savingsPercentage,

                optimizationBreakdown: sumBreakdown(reports),

                workloads: reports.map((report, index) => ({
                    lineNumber: index + 1,
                    workloadName:
                        workloadLines[index].name ||
                        `Workload ${index + 1}`,
                    ...report
                }))
            }
        });

    } catch (error) {
        console.error("Workload calculation error:", error.message);

        const clientErrors = [
            "Current model was not found or is inactive.",
            "Current model has no quality classification for this task.",
            "No active pricing record found",
            "Multiple active pricing records found",
            "No cheaper model is available for routing.",
            "Invalid quality requirement.",
            "Unsupported task type.",
            "Cache pricing is required",
            "A valid cache duration"
        ];

        const isClientError = clientErrors.some((message) =>
            error.message.startsWith(message)
        );

        return res.status(isClientError ? 400 : 500).json({
            success: false,
            message: isClientError
                ? error.message
                : "Unable to calculate workload optimization."
        });
    }
});

module.exports = router;
