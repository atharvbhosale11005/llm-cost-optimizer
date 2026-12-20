import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../services/api";
import "../styles/Optimizer.css";

const STORAGE_KEY = "llm_optimizer_workloads";

const createEmptyWorkload = () => ({
    name: "",
    currentModelId: "",
    requestsPerMonth: 10000,
    inputTokensPerRequest: 500,
    outputTokensPerRequest: 200,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixShare: 0,
    batchShare: 0,
    routingShare: 0,
    cachingEnabled: false,
    cacheWriteShare: 0,
    cacheDurationMinutes: 5,
    inferredFields: [],
    missingFields: []
});

const taskTypes = [
    { value: "chat", label: "Chat" },
    { value: "classification_extraction", label: "Classification / Extraction" },
    { value: "summarisation", label: "Summarisation" },
    { value: "code_generation", label: "Code Generation" },
    { value: "rag_qa", label: "RAG / Q&A" },
    { value: "agentic", label: "Agentic / Multi-step" }
];

const qualityOptions = [
    { value: "must_stay_frontier", label: "Must stay frontier" },
    { value: "good_enough", label: "Good enough is fine" },
    { value: "cheapest_that_works", label: "Cheapest that works" }
];

function Optimizer() {
    const navigate = useNavigate();

    const [models, setModels] = useState([]);
    const [workloads, setWorkloads] = useState(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            return saved ? JSON.parse(saved) : [createEmptyWorkload()];
        } catch {
            return [createEmptyWorkload()];
        }
    });

    const [loadingModels, setLoadingModels] = useState(true);
    const [calculating, setCalculating] = useState(false);

    const [aiText, setAiText] = useState("");
    const [parsing, setParsing] = useState(false);
    const [aiMessage, setAiMessage] = useState("");
    const [aiReviewReady, setAiReviewReady] = useState(false);

    // Load active models from the backend.
    useEffect(() => {
        const loadModels = async () => {
            try {
                const response = await api.get("/models");

                if (response.data.success) {
                    setModels(response.data.data || []);
                } else {
                    toast.error("Unable to retrieve models.");
                }
            } catch (error) {
                toast.error(
                    error.response?.data?.message ||
                    "Failed to load models. Check your backend connection."
                );
            } finally {
                setLoadingModels(false);
            }
        };

        loadModels();
    }, []);

    // Persist form state after changes.
    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(workloads));
        } catch {
            toast.error("Unable to save workload form locally.");
        }
    }, [workloads]);

    const updateWorkload = (index, field, value) => {
        setWorkloads((previous) =>
            previous.map((item, i) =>
                i === index
                    ? { ...item, [field]: value }
                    : item
            )
        );
    };

    const addWorkload = () => {
        if (workloads.length >= 20) {
            toast.warning("Maximum 20 workload lines are allowed.");
            return;
        }

        setWorkloads((previous) => [
            ...previous,
            createEmptyWorkload()
        ]);
    };

    const removeWorkload = (index) => {
        if (workloads.length === 1) {
            toast.warning("At least one workload is required.");
            return;
        }

        setWorkloads((previous) =>
            previous.filter((_, i) => i !== index)
        );
    };

    const clearWorkloads = () => {
        if (!window.confirm("Clear all saved workload details?")) {
            return;
        }

        setWorkloads([createEmptyWorkload()]);
        setAiReviewReady(false);
        setAiMessage("");
        localStorage.removeItem(STORAGE_KEY);
        toast.success("Saved workload details cleared.");
    };

    // Normalize provider and model names before comparing them with the catalogue.
    const normalizeCatalogueValue = (value) =>
        String(value ?? "")
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");

    const findModelId = (providerName, modelName) => {
        const normalizedModel = normalizeCatalogueValue(modelName);
        const normalizedProvider = normalizeCatalogueValue(providerName);

        if (!normalizedModel || models.length === 0) return "";

        // First match the model name. This avoids provider-alias differences
        // such as "Google" versus "Google Gemini".
        const nameMatches = models.filter(
            (model) =>
                normalizeCatalogueValue(model.model_name) === normalizedModel
        );

        if (nameMatches.length === 1) {
            return String(nameMatches[0].id);
        }

        // If model names are duplicated, use the provider to disambiguate.
        if (nameMatches.length > 1 && normalizedProvider) {
            const providerAliases = {
                anthropic: ["anthropic", "claude"],
                claude: ["anthropic", "claude"],
                openai: ["openai"],
                google: ["google", "gemini"],
                googlegemini: ["google", "gemini"],
                gemini: ["google", "gemini"],
                deepseek: ["deepseek"],
                mistral: ["mistral"],
                groq: ["groq"]
            };

            const aliases = providerAliases[normalizedProvider] || [normalizedProvider];
            const providerMatch = nameMatches.find((model) => {
                const catalogueProvider = normalizeCatalogueValue(model.provider_name);
                return aliases.some((alias) => catalogueProvider.includes(alias));
            });

            return providerMatch ? String(providerMatch.id) : "";
        }

        // A provider may be omitted or named differently by the AI. A unique
        // exact model-name match is safe; ambiguous matches remain unselected.
        return "";
    };

    // Convert the backend AI intake response into editable form rows.

    const handleAIIntake = async (event) => {
    event.preventDefault();

    if (loadingModels) {
        toast.info("Please wait while the model catalogue loads.");
        return;
    }

    if (models.length === 0) {
        toast.error("The model catalogue is empty. Please check the backend connection.");
        return;
    }

    if (!aiText.trim()) {
        toast.warning("Please describe your AI workload.");
        return;
    }

    try {
        setParsing(true);
        setAiMessage("");
        setAiReviewReady(false);

        // Normalize plain text or JSON input.
        const workloadDescription = normalizeAIInput(aiText);

        if (workloadDescription.length > 8000) {
            throw new Error(
                "Description cannot exceed 8000 characters."
            );
        }

        // Always send the backend the expected JSON structure.
        const response = await api.post("/intake/parse", {
            text: workloadDescription
        });

        const responseData = response.data;

        if (
            !responseData.success ||
            !Array.isArray(responseData.data?.workloads) ||
            responseData.data.workloads.length === 0
        ) {
            setAiMessage(
                responseData.message ||
                "AI intake is unavailable. Please use the manual workload form."
            );

            return;
        }

        const parsedWorkloads = responseData.data.workloads;

        if (parsedWorkloads.length > 20) {
            setAiMessage(
                "The AI returned more than 20 workload lines. Please enter the workloads manually."
            );

            return;
        }

        const reviewedWorkloads = parsedWorkloads.map((item) => {
            const matchedModelId = findModelId(
                item.providerName,
                item.modelName
            );

            if (!matchedModelId) {
                console.warn("AI model could not be matched to the catalogue:", {
                    providerName: item.providerName,
                    modelName: item.modelName,
                    availableModels: models.map((model) => ({
                        id: model.id,
                        provider: model.provider_name,
                        model: model.model_name
                    }))
                });
            }

            const repeatedPrefixShare = item.repeatedPrefixShare ?? 0;
            const cacheWriteShare = item.cacheWriteShare ?? 0;
            const cacheDurationMinutes =
                item.cacheDurationMinutes ?? item.cacheDuration ?? 5;

            return {
                ...createEmptyWorkload(),
                name: item.name || "",
                currentModelId: matchedModelId,
                requestsPerMonth: item.requestsPerMonth ?? "",
                inputTokensPerRequest: item.inputTokensPerRequest ?? "",
                outputTokensPerRequest: item.outputTokensPerRequest ?? "",
                taskType: item.taskType || "chat",
                qualityRequirement: item.qualityRequirement || "good_enough",
                repeatedPrefixShare,
                cacheWriteShare,
                cacheDurationMinutes,
                batchShare: item.batchShare ?? 0,
                routingShare: item.routingShare ?? 0,
                cachingEnabled: Number(repeatedPrefixShare) > 0,
                inferredFields: Array.isArray(item.inferredFields)
                    ? item.inferredFields
                    : [],
                missingFields: Array.isArray(item.missingFields)
                    ? item.missingFields
                    : []
            };
        });

        setWorkloads(reviewedWorkloads);

        setAiReviewReady(true);

        setAiMessage(
            "AI extraction completed. Review and edit every field before calculating costs. Values marked as inferred were estimated by AI."
        );

        toast.success(
            `${reviewedWorkloads.length} workloads extracted successfully.`
        );

    } catch (error) {
        console.error(
            "AI intake frontend error:",
            error.response?.data || error.message
        );

        setAiMessage(
            error.response?.data?.message ||
            error.message ||
            "AI intake failed. You can continue using the manual workload form."
        );

        toast.error(
            error.response?.data?.message ||
            error.message ||
            "Unable to process AI workload intake."
        );

    } finally {
        setParsing(false);
    }
};

    const normalizeAIInput = (value) => {
    const trimmedValue = value.trim();

    if (!trimmedValue) {
        throw new Error("Please describe your AI workload.");
    }

    // Support JSON input copied from Postman.
    if (trimmedValue.startsWith("{")) {
        try {
            const parsed = JSON.parse(trimmedValue);

            if (
                parsed &&
                typeof parsed.text === "string" &&
                parsed.text.trim()
            ) {
                return parsed.text.trim();
            }

            throw new Error(
                'Invalid JSON format. Please provide a valid "text" property.'
            );
        } catch (error) {
            if (error instanceof SyntaxError) {
                throw new Error(
                    "Invalid JSON. Please check your input format."
                );
            }

            throw error;
        }
    }

    // Support normal plain-text workload descriptions.
    return trimmedValue;
};

    const validateWorkloads = () => {
        for (let i = 0; i < workloads.length; i++) {
            const item = workloads[i];

            if (!item.currentModelId) {
                toast.error(`Select a current model for workload ${i + 1}.`);
                return false;
            }

            const numericFields = [
                ["Requests per month", item.requestsPerMonth],
                ["Input tokens", item.inputTokensPerRequest],
                ["Output tokens", item.outputTokensPerRequest],
                ["Routing share", item.routingShare],
                ["Batch share", item.batchShare],
                ["Repeated prefix share", item.repeatedPrefixShare],
                ["Cache write share", item.cacheWriteShare]
            ];

            for (const [label, value] of numericFields) {
                if (value === "" || !Number.isFinite(Number(value))) {
                    toast.error(`${label} is required for workload ${i + 1}.`);
                    return false;
                }

                if (Number(value) < 0) {
                    toast.error(`${label} cannot be negative.`);
                    return false;
                }
            }

            if (
                Number(item.routingShare) > 1 ||
                Number(item.batchShare) > 1 ||
                Number(item.repeatedPrefixShare) > 1 ||
                Number(item.cacheWriteShare) > 1
            ) {
                toast.error("Share values must be between 0 and 1.");
                return false;
            }

            if (
                Number(item.routingShare) + Number(item.batchShare) > 1
            ) {
                toast.error(
                    `Routing share + batch share cannot exceed 1 in workload ${i + 1}.`
                );
                return false;
            }

            if (
                item.cachingEnabled &&
                (!item.cacheDurationMinutes ||
                    Number(item.cacheDurationMinutes) <= 0)
            ) {
                toast.error(`Enter a valid cache duration for workload ${i + 1}.`);
                return false;
            }

            if (!item.taskType || !item.qualityRequirement) {
                toast.error(`Complete task and quality requirements for workload ${i + 1}.`);
                return false;
            }
        }

        return true;
    };

    const handleCalculate = async (event) => {
        event.preventDefault();

        if (!validateWorkloads()) return;

        const payload = {
            workloads: workloads.map((item, index) => ({
                name: item.name.trim() || `Workload ${index + 1}`,

                currentModelId: item.currentModelId,

                workload: {
                    requestsPerMonth: Number(item.requestsPerMonth),
                    inputTokensPerRequest: Number(item.inputTokensPerRequest),
                    outputTokensPerRequest: Number(item.outputTokensPerRequest)
                },

                taskType: item.taskType,
                qualityRequirement: item.qualityRequirement,

                routingShare: Number(item.routingShare),
                batchShare: Number(item.batchShare),

                cacheOptions: item.cachingEnabled
                    ? {
                        repeatedPrefixShare: Number(item.repeatedPrefixShare),
                        cacheWriteShare: Number(item.cacheWriteShare),
                        cacheDurationMinutes: Number(item.cacheDurationMinutes)
                    }
                    : null
            }))
        };

        try {
            setCalculating(true);

            const response = await api.post(
                "/workloads/calculate",
                payload
            );

            if (!response.data.success) {
                throw new Error(
                    response.data.message || "Calculation failed."
                );
            }

            navigate("/results", {
                state: {
                    result: response.data.data,
                    calculationInput: payload
                }
            });
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to calculate optimization."
            );
        } finally {
            setCalculating(false);
        }
    };

    const isInferred = (item, field) =>
        item.inferredFields?.includes(field);

    const inferredBadge = (item, field) =>
        isInferred(item, field) ? (
            <span className="optimizer-inferred-badge">
                AI inferred
            </span>
        ) : null;



    return (
        <main className="optimizer-page">
            <div className="container py-4 py-md-5 optimizer-container">

                {/* PAGE HEADER */}
                <header className="optimizer-header d-flex flex-wrap justify-content-between align-items-end gap-3">
                    <div>
                        <span className="optimizer-eyebrow">
                            Workload Analysis
                        </span>
                        <h1>LLM Cost Optimizer</h1>
                        <p className="mb-0">
                            Analyze your AI workloads and discover tailored cost
                            and routing optimization opportunities.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="optimizer-clear-btn"
                        onClick={clearWorkloads}
                    >
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M3 6h18" />
                            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                        </svg>
                        Clear Saved Workloads
                    </button>
                </header>

                {/* AI INTAKE */}
                <div className="optimizer-ai-wrapper mb-5">
                    <section
                        className={`optimizer-ai-card${
                            parsing ? " is-parsing" : ""
                        }${aiReviewReady ? " is-ready" : ""}`}
                        aria-labelledby="ai-intake-heading"
                        aria-busy={parsing}
                    >
                        <div className="optimizer-ai-accent" aria-hidden="true" />
                        <div className="optimizer-ai-glow" aria-hidden="true" />

                        <div className="optimizer-ai-body">
                            <div className="optimizer-ai-header">
                                <div className="optimizer-ai-header-main">
                                    <div className="optimizer-ai-icon" aria-hidden="true">
                                        <svg
                                            width="21"
                                            height="21"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        >
                                            <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
                                        </svg>
                                    </div>

                                    <div>
                                        <div className="optimizer-ai-title-row">
                                            <h2
                                                id="ai-intake-heading"
                                                className="optimizer-ai-title mb-0"
                                            >
                                                AI-Powered Workload Intake
                                            </h2>
                                            <span className="optimizer-ai-pill">
                                                Smart Parse
                                            </span>
                                        </div>
                                        <p className="optimizer-ai-subtitle mb-0">
                                            Describe your AI workload in plain English (or paste JSON).
                                            AI will extract structured parameters for your review.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="optimizer-ai-hints" aria-hidden="true">
                                <span className="optimizer-ai-hint-label">Include:</span>
                                <span className="optimizer-ai-chip">Model names</span>
                                <span className="optimizer-ai-chip">Monthly requests</span>
                                <span className="optimizer-ai-chip">Token estimates</span>
                                <span className="optimizer-ai-chip">Caching &amp; batching</span>
                            </div>

                            <form onSubmit={handleAIIntake}>
                                <label
                                    htmlFor="ai-workload-input"
                                    className="visually-hidden"
                                >
                                    Describe your AI workload
                                </label>

                                <div className="optimizer-ai-input-shell">
                                    <textarea
                                        id="ai-workload-input"
                                        className="form-control optimizer-ai-textarea"
                                        rows="4"
                                        maxLength="8000"
                                        value={aiText}
                                        onChange={(event) => setAiText(event.target.value)}
                                        placeholder="Example: We run a support bot using GPT-4-class models, approximately 40,000 chats per month, with a long system prompt. We also run a nightly job that tags 200,000 tickets."
                                    />

                                    <div
                                        className="optimizer-ai-scan-bar"
                                        aria-hidden="true"
                                    />

                                    <div className="optimizer-ai-input-footer">
                                        <div className="optimizer-ai-meter">
                                            <div
                                                className="optimizer-ai-meter-track"
                                                aria-hidden="true"
                                            >
                                                <div
                                                    className="optimizer-ai-meter-fill"
                                                    style={{
                                                        "--char-ratio": Math.min(aiText.length / 8000, 1)
                                                    }}
                                                />
                                            </div>
                                            <span className="optimizer-char-count">
                                                {aiText.length.toLocaleString()} / 8,000 characters
                                            </span>
                                        </div>

                                        <button
                                            type="submit"
                                            className="optimizer-ai-btn"
                                            disabled={parsing}
                                        >
                                            {parsing ? (
                                                <span
                                                    className="spinner-border spinner-border-sm"
                                                    aria-hidden="true"
                                                />
                                            ) : (
                                                <svg
                                                    width="15"
                                                    height="15"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth="2.2"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    aria-hidden="true"
                                                >
                                                    <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
                                                </svg>
                                            )}
                                            <span>
                                                {parsing ? "Analyzing..." : "Extract Workloads"}
                                            </span>
                                            {!parsing && (
                                                <span
                                                    className="optimizer-ai-btn-arrow"
                                                    aria-hidden="true"
                                                >
                                                    →
                                                </span>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </form>

                            <ol
                                className="optimizer-ai-flow"
                                aria-label="AI intake workflow steps"
                            >
                                <li
                                    className={`optimizer-ai-step${
                                        !parsing && !aiReviewReady ? " is-active" : " is-done"
                                    }`}
                                >
                                    <span className="optimizer-ai-step-dot" aria-hidden="true">
                                        1
                                    </span>
                                    <span>Describe workload</span>
                                </li>
                                <li className="optimizer-ai-step-line" aria-hidden="true" />
                                <li
                                    className={`optimizer-ai-step${
                                        parsing ? " is-active" : aiReviewReady ? " is-done" : ""
                                    }`}
                                >
                                    <span className="optimizer-ai-step-dot" aria-hidden="true">
                                        2
                                    </span>
                                    <span>AI extracts fields</span>
                                </li>
                                <li className="optimizer-ai-step-line" aria-hidden="true" />
                                <li
                                    className={`optimizer-ai-step${
                                        aiReviewReady ? " is-active" : ""
                                    }`}
                                >
                                    <span className="optimizer-ai-step-dot" aria-hidden="true">
                                        3
                                    </span>
                                    <span>Review &amp; calculate</span>
                                </li>
                            </ol>

                            {aiMessage && (
                                <div
                                    className={`optimizer-ai-alert mt-3 ${
                                        aiReviewReady
                                            ? "optimizer-ai-alert-success"
                                            : "optimizer-ai-alert-warning"
                                    }`}
                                    role="status"
                                    aria-live="polite"
                                >
                                    <span className="optimizer-ai-alert-icon" aria-hidden="true">
                                        {aiReviewReady ? (
                                            <svg
                                                width="18"
                                                height="18"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2.2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            >
                                                <path d="M20 6 9 17l-5-5" />
                                            </svg>
                                        ) : (
                                            <svg
                                                width="18"
                                                height="18"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2.2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            >
                                                <path d="M12 9v4" />
                                                <path d="M12 17h.01" />
                                                <path d="m10.29 3.86-8.48 14.7A2 2 0 0 0 3.53 21h16.94a2 2 0 0 0 1.72-2.44L13.71 3.86a2 2 0 0 0-3.42 0Z" />
                                            </svg>
                                        )}
                                    </span>
                                    <span>{aiMessage}</span>
                                </div>
                            )}
                        </div>
                    </section>
                </div>

                {/* MANUAL WORKLOAD FORM */}
                <form
                    onSubmit={handleCalculate}
                    aria-labelledby="workload-config-heading"
                >
                    <div className="optimizer-toolbar d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                        <div>
                            <div className="d-flex align-items-center gap-2 flex-wrap">
                                <h2
                                    id="workload-config-heading"
                                    className="optimizer-section-title mb-0"
                                >
                                    Workload Configuration
                                </h2>
                                <span className="optimizer-count-pill">
                                    {workloads.length} / 20
                                </span>
                            </div>
                            <p className="optimizer-section-subtitle mb-0">
                                Add and configure up to 20 workload lines.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="optimizer-add-btn"
                            onClick={addWorkload}
                            disabled={workloads.length >= 20}
                        >
                            + Add Workload
                        </button>
                    </div>

                    {loadingModels ? (
                        <div
                            className="optimizer-loading-card text-center"
                            role="status"
                            aria-live="polite"
                        >
                            <div className="spinner-border text-primary" />
                            <p className="mt-3 mb-0">
                                Loading model catalogue...
                            </p>
                        </div>
                    ) : models.length === 0 ? (
                        <div className="alert alert-warning optimizer-empty-alert">
                            No active models were returned by the backend.
                            Check your model catalogue.
                        </div>
                    ) : (
                        workloads.map((item, index) => (
                            <section
                                className="optimizer-workload-card"
                                key={index}
                                style={{ "--stagger": Math.min(index, 6) }}
                                aria-label={`Workload ${index + 1}`}
                            >
                                {/* WORKLOAD TITLE */}
                                <div className="optimizer-workload-heading">
                                    <div className="d-flex align-items-center gap-2 flex-wrap">
                                        <span className="optimizer-workload-index">
                                            {String(index + 1).padStart(2, "0")}
                                        </span>
                                        <h3 className="optimizer-workload-title mb-0">
                                            Workload {index + 1}
                                            {item.name.trim() && (
                                                <span className="optimizer-workload-subtitle">
                                                    — {item.name.trim()}
                                                </span>
                                            )}
                                        </h3>
                                    </div>

                                    <button
                                        type="button"
                                        className="optimizer-remove-btn"
                                        onClick={() => removeWorkload(index)}
                                    >
                                        Remove
                                    </button>
                                </div>

                                {/* BASIC DETAILS */}
                                <div className="row g-3">
                                    <div className="col-md-6">
                                        <label
                                            htmlFor={`workload-name-${index}`}
                                            className="form-label optimizer-field-label"
                                        >
                                            Workload Name
                                        </label>

                                        <input
                                            id={`workload-name-${index}`}
                                            type="text"
                                            className="form-control"
                                            placeholder="e.g. Customer Support Chat"
                                            value={item.name}
                                            onChange={(e) =>
                                                updateWorkload(index, "name", e.target.value)
                                            }
                                        />
                                    </div>

                                    <div className="col-md-6">
                                        <label
                                            htmlFor={`workload-model-${index}`}
                                            className="form-label optimizer-field-label"
                                        >
                                            Current Provider and Model
                                            {inferredBadge(item, "modelName")}
                                        </label>

                                        <select
                                            id={`workload-model-${index}`}
                                            className="form-select"
                                            value={item.currentModelId}
                                            onChange={(e) =>
                                                updateWorkload(index, "currentModelId", e.target.value)
                                            }
                                            required
                                        >
                                            <option value="">
                                                Select current model
                                            </option>

                                            {models.map((model) => (
                                                <option
                                                    key={model.id}
                                                    value={String(model.id)}
                                                >
                                                    {model.provider_name} — {model.model_name}
                                                </option>
                                            ))}
                                        </select>

                                        {aiReviewReady &&
                                            item.currentModelId === "" && (
                                                <small className="optimizer-field-error">
                                                    Select a matching model from the catalogue.
                                                </small>
                                            )}
                                    </div>

                                    <div className="col-md-4">
                                        <label
                                            htmlFor={`workload-requests-${index}`}
                                            className="form-label optimizer-field-label"
                                        >
                                            Requests per Month
                                            {inferredBadge(item, "requestsPerMonth")}
                                        </label>

                                        <input
                                            id={`workload-requests-${index}`}
                                            type="number"
                                            min="0"
                                            className="form-control"
                                            value={item.requestsPerMonth}
                                            onChange={(e) =>
                                                updateWorkload(index, "requestsPerMonth", e.target.value)
                                            }
                                            required
                                        />
                                    </div>

                                    <div className="col-md-4">
                                        <label
                                            htmlFor={`workload-input-tokens-${index}`}
                                            className="form-label optimizer-field-label"
                                        >
                                            Average Input Tokens
                                            {inferredBadge(item, "inputTokensPerRequest")}
                                        </label>

                                        <input
                                            id={`workload-input-tokens-${index}`}
                                            type="number"
                                            min="0"
                                            className="form-control"
                                            value={item.inputTokensPerRequest}
                                            onChange={(e) =>
                                                updateWorkload(index, "inputTokensPerRequest", e.target.value)
                                            }
                                            required
                                        />
                                    </div>

                                    <div className="col-md-4">
                                        <label
                                            htmlFor={`workload-output-tokens-${index}`}
                                            className="form-label optimizer-field-label"
                                        >
                                            Average Output Tokens
                                            {inferredBadge(item, "outputTokensPerRequest")}
                                        </label>

                                        <input
                                            id={`workload-output-tokens-${index}`}
                                            type="number"
                                            min="0"
                                            className="form-control"
                                            value={item.outputTokensPerRequest}
                                            onChange={(e) =>
                                                updateWorkload(index, "outputTokensPerRequest", e.target.value)
                                            }
                                            required
                                        />
                                    </div>

                                    {/* TASK AND QUALITY */}
                                    <div className="col-md-6">
                                        <label
                                            htmlFor={`workload-task-${index}`}
                                            className="form-label optimizer-field-label"
                                        >
                                            Task Type
                                            {inferredBadge(item, "taskType")}
                                        </label>

                                        <select
                                            id={`workload-task-${index}`}
                                            className="form-select"
                                            value={item.taskType}
                                            onChange={(e) =>
                                                updateWorkload(index, "taskType", e.target.value)
                                            }
                                        >
                                            {taskTypes.map((task) => (
                                                <option
                                                    key={task.value}
                                                    value={task.value}
                                                >
                                                    {task.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="col-md-6">
                                        <label
                                            htmlFor={`workload-quality-${index}`}
                                            className="form-label optimizer-field-label"
                                        >
                                            Quality Requirement
                                            {inferredBadge(item, "qualityRequirement")}
                                        </label>

                                        <select
                                            id={`workload-quality-${index}`}
                                            className="form-select"
                                            value={item.qualityRequirement}
                                            onChange={(e) =>
                                                updateWorkload(index, "qualityRequirement", e.target.value)
                                            }
                                        >
                                            {qualityOptions.map((quality) => (
                                                <option
                                                    key={quality.value}
                                                    value={quality.value}
                                                >
                                                    {quality.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <hr className="optimizer-section-divider" />

                                {/* OPTIMIZATION OPTIONS */}
                                <h4 className="optimizer-options-title">
                                    Optimization Options
                                </h4>

                                <div className="row g-3">
                                    {/* CACHING */}
                                    <div className="col-12">
                                        <div className="optimizer-cache-panel">
                                            <div className="form-check form-switch mb-0">
                                                <input
                                                    className="form-check-input"
                                                    type="checkbox"
                                                    id={`cache-${index}`}
                                                    checked={item.cachingEnabled}
                                                    onChange={(e) =>
                                                        updateWorkload(index, "cachingEnabled", e.target.checked)
                                                    }
                                                />

                                                <label
                                                    className="form-check-label fw-semibold"
                                                    htmlFor={`cache-${index}`}
                                                >
                                                    Enable Prompt Caching
                                                </label>
                                            </div>

                                            {item.cachingEnabled && (
                                                <div className="optimizer-cache-box row g-3 mt-2">
                                                    <div className="col-md-4">
                                                        <label
                                                            htmlFor={`cache-prefix-${index}`}
                                                            className="form-label optimizer-field-label"
                                                        >
                                                            Repeated Prefix Share
                                                            {inferredBadge(item, "repeatedPrefixShare")}
                                                        </label>

                                                        <input
                                                            id={`cache-prefix-${index}`}
                                                            type="number"
                                                            min="0"
                                                            max="1"
                                                            step="0.01"
                                                            className="form-control"
                                                            aria-describedby={`cache-prefix-help-${index}`}
                                                            value={item.repeatedPrefixShare}
                                                            onChange={(e) =>
                                                                updateWorkload(index, "repeatedPrefixShare", e.target.value)
                                                            }
                                                        />

                                                        <small
                                                            id={`cache-prefix-help-${index}`}
                                                            className="optimizer-help-text d-block"
                                                        >
                                                            0 to 1. Example: 0.5 = 50%
                                                        </small>
                                                    </div>

                                                    <div className="col-md-4">
                                                        <label
                                                            htmlFor={`cache-write-${index}`}
                                                            className="form-label optimizer-field-label"
                                                        >
                                                            Cache Write Share
                                                        </label>

                                                        <input
                                                            id={`cache-write-${index}`}
                                                            type="number"
                                                            min="0"
                                                            max="1"
                                                            step="0.01"
                                                            className="form-control"
                                                            aria-describedby={`cache-write-help-${index}`}
                                                            value={item.cacheWriteShare}
                                                            onChange={(e) =>
                                                                updateWorkload(index, "cacheWriteShare", e.target.value)
                                                            }
                                                        />

                                                        <small
                                                            id={`cache-write-help-${index}`}
                                                            className="optimizer-help-text d-block"
                                                        >
                                                            Share of requests writing a cache.
                                                        </small>
                                                    </div>

                                                    <div className="col-md-4">
                                                        <label
                                                            htmlFor={`cache-duration-${index}`}
                                                            className="form-label optimizer-field-label"
                                                        >
                                                            Cache Duration (Minutes)
                                                        </label>

                                                        <input
                                                            id={`cache-duration-${index}`}
                                                            type="number"
                                                            min="1"
                                                            className="form-control"
                                                            value={item.cacheDurationMinutes}
                                                            onChange={(e) =>
                                                                updateWorkload(index, "cacheDurationMinutes", e.target.value)
                                                            }
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* BATCH */}
                                    <div className="col-md-6">
                                        <label
                                            htmlFor={`batch-share-${index}`}
                                            className="form-label optimizer-field-label"
                                        >
                                            Batch Eligible Request Share
                                            {inferredBadge(item, "batchShare")}
                                        </label>

                                        <input
                                            id={`batch-share-${index}`}
                                            type="number"
                                            min="0"
                                            max="1"
                                            step="0.01"
                                            className="form-control"
                                            aria-describedby={`batch-help-${index}`}
                                            value={item.batchShare}
                                            onChange={(e) =>
                                                updateWorkload(index, "batchShare", e.target.value)
                                            }
                                        />

                                        <small
                                            id={`batch-help-${index}`}
                                            className="optimizer-help-text d-block"
                                        >
                                            Requests that can wait up to 24 hours. Use 0 to 1.
                                        </small>
                                    </div>

                                    {/* ROUTING */}
                                    <div className="col-md-6">
                                        <label
                                            htmlFor={`routing-share-${index}`}
                                            className="form-label optimizer-field-label"
                                        >
                                            Routing Share
                                        </label>

                                        <input
                                            id={`routing-share-${index}`}
                                            type="number"
                                            min="0"
                                            max="1"
                                            step="0.01"
                                            className="form-control"
                                            aria-describedby={`routing-help-${index}`}
                                            value={item.routingShare}
                                            onChange={(e) =>
                                                updateWorkload(index, "routingShare", e.target.value)
                                            }
                                        />

                                        <small
                                            id={`routing-help-${index}`}
                                            className="optimizer-help-text d-block"
                                        >
                                            Share of easy requests eligible for smaller models. Use 0 to 1.
                                        </small>
                                    </div>
                                </div>

                                {/* MISSING AI FIELDS */}
                                {item.missingFields?.length > 0 && (
                                    <div className="optimizer-missing-fields">
                                        <strong>AI could not determine:</strong>
                                        <ul className="mb-1 mt-2">
                                            {item.missingFields.map((field, i) => (
                                                <li key={i}>{field}</li>
                                            ))}
                                        </ul>
                                        <span>
                                            Review and complete these values before calculation.
                                        </span>
                                    </div>
                                )}
                            </section>
                        ))
                    )}

                    {/* SUBMIT */}
                    <div className="optimizer-submit-bar d-flex flex-wrap justify-content-between align-items-center gap-3">
                        <span className="optimizer-submit-meta">
                            {workloads.length} of 20 workload lines configured
                        </span>

                        <button
                            type="submit"
                            className="optimizer-submit"
                            disabled={
                                calculating ||
                                loadingModels ||
                                models.length === 0
                            }
                        >
                            {calculating && (
                                <span
                                    className="spinner-border spinner-border-sm"
                                    aria-hidden="true"
                                />
                            )}
                            {calculating
                                ? "Calculating Optimization..."
                                : "Calculate Optimization"}
                        </button>
                    </div>
                </form>
            </div>
        </main>
    );
}

export default Optimizer;