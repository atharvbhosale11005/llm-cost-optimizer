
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

function roundCost(value) {
    return Number(value.toFixed(6));
}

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
        return `Required fields are missing in workload line ${index + 1}.`;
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
        return `Unsupported task type in workload line ${index + 1}.`;
    }

    if (
        !SUPPORTED_QUALITY_REQUIREMENTS.includes(
            qualityRequirement
        )
    ) {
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

    if (cacheOptions !== null) {
        const {
            cacheDurationMinutes,
            repeatedPrefixShare,
            cacheWriteShare
        } = cacheOptions;

        if (
            !Number.isInteger(cacheDurationMinutes) ||
            cacheDurationMinutes <= 0
        ) {
            return `Invalid cache duration in workload line ${index + 1}.`;
        }

        if (
            !Number.isFinite(repeatedPrefixShare) ||
            repeatedPrefixShare < 0 ||
            repeatedPrefixShare > 1
        ) {
            return `Invalid repeated prefix share in workload line ${index + 1}.`;
        }

        if (
            !Number.isFinite(cacheWriteShare) ||
            cacheWriteShare < 0 ||
            cacheWriteShare > 1
        ) {
            return `Invalid cache write share in workload line ${index + 1}.`;
        }
    }

    if (
        !pricingOptions ||
        typeof pricingOptions !== "object" ||
        Array.isArray(pricingOptions)
    ) {
        return `Invalid pricing options in workload line ${index + 1}.`;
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

function sumBreakdown(reports) {
    const totals = {
        modelDowngradeSavings: 0,
        routingSavings: 0,
        batchSavings: 0,
        cachingSavings: 0,
        optimizationSavings: 0,
        preDiscountCost: 0,
        meterlineDiscount: 0,
        totalMonthlySavings: 0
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

function getWorkloadName(line, index) {
    return line.name || `Workload ${index + 1}`;
}

router.post("/calculate", async (req, res) => {
    try {
        const body = req.body || {};

        // Support both single-workload and multiple-workload requests.
        const isMultipleWorkloads = Array.isArray(body.workloads);

        let workloadLines;

        if (isMultipleWorkloads) {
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

        // Validate all lines before starting calculations.
        // Invalid lines are reported individually in multi-workload mode.
        const validationErrors = workloadLines.map(
            (line, index) => validateWorkloadLine(line, index)
        );

        if (!isMultipleWorkloads) {
            if (validationErrors[0]) {
                return res.status(400).json({
                    success: false,
                    message: validationErrors[0]
                });
            }

            const report = await optimizeWorkload({
                currentModelId: body.currentModelId,
                workload: body.workload,
                taskType: body.taskType,
                qualityRequirement: body.qualityRequirement,
                routingShare: body.routingShare ?? 0,
                batchShare: body.batchShare ?? 0,
                cacheOptions: body.cacheOptions ?? null,
                pricingOptions:
                    body.pricingOptions !== undefined
                        ? body.pricingOptions
                        : {}
            });

            return res.status(200).json({
                success: true,
                message:
                    "Workload optimization calculated successfully.",
                data: report
            });
        }

        // Calculate each valid workload independently.
        // Promise.allSettled prevents one failed line from
        // cancelling the results of other workload lines.
        const calculationResults = await Promise.allSettled(
            workloadLines.map((line, index) => {
                if (validationErrors[index]) {
                    return Promise.reject(
                        new Error(validationErrors[index])
                    );
                }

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
                            : body.pricingOptions ?? {}
                });
            })
        );

        const successfulWorkloads = [];
        const failedWorkloads = [];

        calculationResults.forEach((result, index) => {
            const line = workloadLines[index];

            if (result.status === "fulfilled") {
                successfulWorkloads.push({
                    lineNumber: index + 1,
                    workloadName: getWorkloadName(line, index),
                    ...result.value
                });
            } else {
                failedWorkloads.push({
                    lineNumber: index + 1,
                    workloadName: getWorkloadName(line, index),
                    message:
                        result.reason?.message ||
                        "Unable to calculate this workload."
                });
            }
        });

        // Do not return misleading aggregate totals when every line fails.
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

        // Aggregate only successfully calculated workloads.
        const currentMonthlyCost = successfulWorkloads.reduce(
            (total, report) =>
                total + report.currentMonthlyCost,
            0
        );

        const optimizedMonthlyCost = successfulWorkloads.reduce(
            (total, report) =>
                total + report.optimizedMonthlyCost,
            0
        );

        const optimizationSavings = successfulWorkloads.reduce(
            (total, report) =>
                total + report.optimizationSavings,
            0
        );

        const meterlineDiscount = successfulWorkloads.reduce(
            (total, report) =>
                total + report.meterlineDiscount,
            0
        );

        const monthlySavings =
            optimizationSavings + meterlineDiscount;

        const annualSavings =
            monthlySavings * 12;

        const savingsPercentage =
            currentMonthlyCost > 0
                ? (monthlySavings / currentMonthlyCost) * 100
                : 0;

        const optimizationBreakdown =
            sumBreakdown(successfulWorkloads);

        const hasFailures =
            failedWorkloads.length > 0;

        return res.status(200).json({
            success: true,
            message: hasFailures
                ? "Some workload optimizations completed successfully. Review the failed workload lines."
                : "All workload optimizations calculated successfully.",

            data: {
                totalWorkloads: workloadLines.length,

                successfulWorkloads:
                    successfulWorkloads.length,

                failedWorkloads:
                    failedWorkloads.length,

                hasFailures,

                currentMonthlyCost:
                    roundCost(currentMonthlyCost),

                optimizedMonthlyCost:
                    roundCost(optimizedMonthlyCost),

                optimizationSavings:
                    roundCost(optimizationSavings),

                meterlineDiscount:
                    roundCost(meterlineDiscount),

                monthlySavings:
                    roundCost(monthlySavings),

                annualSavings:
                    roundCost(annualSavings),

                savingsPercentage:
                    roundCost(savingsPercentage),

                optimizationBreakdown,

                workloads: successfulWorkloads,

                errors: failedWorkloads
            }
        });

    } catch (error) {
        console.error(
            "Workload calculation error:",
            error.message
        );

        const clientErrorPrefixes = [
            "Current model was not found or is inactive.",
            "Current model has no quality classification",
            "Current model has an invalid quality classification.",
            "Current model does not meet the selected quality requirement",
            "No active pricing record found",
            "Multiple active pricing records found",
            "No cheaper model is available for routing.",
            "No suitable cheaper model is available for routing.",
            "Invalid quality requirement.",
            "Unsupported task type.",
            "Cache pricing is required",
            "Cache pricing is unavailable",
            "Cache duration must be",
            "Repeated prefix share must be",
            "Cache write share must be",
            "Batch pricing is unavailable.",
            "Routed model must be cheaper",
            "The routed model must be cheaper",
            "Workload and current pricing are required.",
            "Requests per month must be",
            "Token counts must be",
            "Routing share must be",
            "Batch share must be",
            "Pricing options must be",
            "Cache options must be"
        ];

        const isClientError = clientErrorPrefixes.some(
            (message) =>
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
