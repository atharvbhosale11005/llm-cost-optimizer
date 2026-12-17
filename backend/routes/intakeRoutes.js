
const express = require("express");
const router = express.Router();

const {
    parseWorkloadDescription
} = require("../services/aiIntakeService");

const MAX_DESCRIPTION_LENGTH = 8000;

router.post("/parse", async (req, res) => {
    try {
        // Accept JSON body: { "text": "workload description" }
        const { text } = req.body || {};

        if (typeof text !== "string" || !text.trim()) {
            return res.status(400).json({
                success: false,
                code: "INVALID_INPUT",
                message: "Please provide a workload description.",
                fallback: {
                    available: true,
                    mode: "manual"
                }
            });
        }

        if (text.length > MAX_DESCRIPTION_LENGTH) {
            return res.status(400).json({
                success: false,
                code: "INPUT_TOO_LONG",
                message: `Description cannot exceed ${MAX_DESCRIPTION_LENGTH} characters.`,
                fallback: {
                    available: true,
                    mode: "manual"
                }
            });
        }

        const data = await parseWorkloadDescription(text.trim());

        return res.status(200).json({
            success: true,
            message: "Workload description parsed successfully.",
            aiEnabled: true,
            requiresReview: true,
            data
        });

    } catch (error) {
        console.error("AI intake error:", error.message);

        if (error.code === "AI_INTAKE_DISABLED") {
            return res.status(503).json({
                success: false,
                code: "AI_INTAKE_DISABLED",
                message: "AI workload intake is currently unavailable.",
                aiEnabled: false,
                fallback: {
                    available: true,
                    mode: "manual",
                    message: "Please enter your workload details using the manual form."
                }
            });
        }

        if (error.code === "AI_DAILY_LIMIT_REACHED") {
            return res.status(429).json({
                success: false,
                code: "AI_DAILY_LIMIT_REACHED",
                message: "Daily AI processing budget has been reached. Please try again tomorrow.",
                aiEnabled: true,
                fallback: {
                    available: true,
                    mode: "manual"
                }
            });
        }

        return res.status(503).json({
            success: false,
            code: "AI_INTAKE_FAILED",
            message: "Unable to process the description. Please use manual workload entry.",
            aiEnabled: true,
            fallback: {
                available: true,
                mode: "manual"
            }
        });
    }
});

module.exports = router;
