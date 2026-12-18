
import { useLocation, useNavigate } from "react-router-dom";
import "../styles/Result.css";

function formatCurrency(value) {
    const amount = Number(value);

    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number.isFinite(amount) ? amount : 0);
}

function formatPercentage(value) {
    const percentage = Number(value);

    return `${(
        Number.isFinite(percentage) ? percentage : 0
    ).toFixed(2)}%`;
}

function Results() {
    const location = useLocation();
    const navigate = useNavigate();
    const result = location.state?.result;
    const calculationInput = location.state?.calculationInput;
    if (!result) {
        return (
            <main className="results-page">
                <div className="container py-5 results-container">
                    <div className="results-empty-state" role="status">
                        <div className="results-empty-icon" aria-hidden="true">
                            <svg
                                width="26"
                                height="26"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M3 3v18h18" />
                                <path d="m19 9-5 5-4-4-3 3" />
                            </svg>
                        </div>

                        <h1 className="results-empty-title">
                            No Optimization Results Yet
                        </h1>

                        <p className="results-empty-desc">
                            No optimization results are available yet. Enter a
                            workload to calculate your savings.
                        </p>

                        <button
                            type="button"
                            className="results-primary-btn"
                            onClick={() => navigate("/optimizer")}
                        >
                            Go to Optimizer
                        </button>
                    </div>
                </div>
            </main>
        );
    }

    const workloads = Array.isArray(result.workloads)
        ? result.workloads
        : [result];

    const errors = Array.isArray(result.errors)
        ? result.errors
        : [];

    const currentCost = Number(result.currentMonthlyCost) || 0;
    const optimizedCost = Number(result.optimizedMonthlyCost) || 0;
    const monthlySavings = Number(result.monthlySavings) || 0;

    const annualSavings =
        result.annualSavings !== null &&
        result.annualSavings !== undefined &&
        Number.isFinite(Number(result.annualSavings))
            ? Number(result.annualSavings)
            : monthlySavings * 12;

    const savingsPercentage = Number(result.savingsPercentage) || 0;

    const totalWorkloads =
        Number(result.totalWorkloads) ||
        workloads.length + errors.length;

    const successfulWorkloads =
        Number(result.successfulWorkloads) ||
        workloads.length;

    const failedWorkloads =
        Number(result.failedWorkloads) ||
        errors.length;

    const hasFailures =
        result.hasFailures === true || failedWorkloads > 0;

    const maxCost = Math.max(currentCost, optimizedCost, 1);

    const breakdown = result.optimizationBreakdown || {};

    const breakdownItems = [
        {
            label: "Model Downgrade",
            value: breakdown.modelDowngradeSavings
        },
        {
            label: "Intelligent Routing",
            value: breakdown.routingSavings
        },
        {
            label: "Batch Processing",
            value: breakdown.batchSavings
        },
        {
            label: "Prompt Caching",
            value: breakdown.cachingSavings
        },
        {
            label: "Meterline Discount",
            value:
                breakdown.meterlineDiscount ??
                result.meterlineDiscount
        }
    ];

    return (
        <main className="results-page">
            <div className="container py-5 results-container">

                {/* HEADER */}
                <header className="results-header d-flex flex-wrap justify-content-between align-items-end gap-3">
                    <div>
                        <span className="results-eyebrow">
                            Cost Analysis Report
                        </span>

                        <h1>Optimization Results</h1>

                        <p className="results-subtitle mb-0">
                            Review your workload cost analysis and projected
                            savings.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="results-secondary-btn"
                        onClick={() => navigate("/optimizer")}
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
                            <path d="M12 5v14" />
                            <path d="M5 12h14" />
                        </svg>
                        New Analysis
                    </button>
                </header>

                {/* PARTIAL RESULTS WARNING */}
                {hasFailures && (
                    <div className="alert alert-warning mt-4" role="alert">
                        <h2 className="h6">
                            Partial Optimization Results
                        </h2>

                        <p className="mb-1">
                            {successfulWorkloads} of {totalWorkloads} workloads
                            were calculated successfully.
                        </p>

                        <p className="mb-0">
                            Cost totals and savings below include only
                            successfully calculated workloads. Review the
                            failed workload details before making decisions.
                        </p>
                    </div>
                )}

                {/* EXECUTIVE SAVINGS BANNER */}
                <section
                    className="results-meterline"
                    aria-label="Savings summary"
                >
                    <div className="row align-items-center g-3">
                        <div className="col-md-8">
                            <span className="results-meterline-eyebrow">
                                Projected Impact
                            </span>

                            <h2 className="results-meterline-title">
                                You could save{" "}
                                <span>{formatCurrency(monthlySavings)}</span>{" "}
                                per month ({formatPercentage(savingsPercentage)})
                            </h2>

                            <p className="results-meterline-desc mb-0">
                                Reducing monthly spend from{" "}
                                <strong>{formatCurrency(currentCost)}</strong>{" "}
                                to{" "}
                                <strong>{formatCurrency(optimizedCost)}</strong>{" "}
                                unlocks{" "}
                                <strong>{formatCurrency(annualSavings)}</strong>{" "}
                                in estimated annual savings.
                            </p>
                        </div>

                        <div className="col-md-4 text-md-end">
                            <div className="results-meterline-pill">
                                {formatPercentage(savingsPercentage)} Cost
                                Reduction
                            </div>
                        </div>
                    </div>
                </section>

                {/* KPI STAT CARDS */}
                <section
                    aria-label="Key financial metrics"
                    className="mb-4"
                >
                    <div className="row g-4">
                        <div className="col-md-6 col-lg-3">
                            <article
                                className="results-stat-card"
                                style={{ "--stagger": 0 }}
                            >
                                <p className="results-stat-label">
                                    Current Monthly Cost
                                </p>

                                <div className="results-stat-value">
                                    {formatCurrency(currentCost)}
                                </div>
                            </article>
                        </div>

                        <div className="col-md-6 col-lg-3">
                            <article
                                className="results-stat-card"
                                style={{ "--stagger": 1 }}
                            >
                                <p className="results-stat-label">
                                    Optimized Monthly Cost
                                </p>

                                <div className="results-stat-value primary">
                                    {formatCurrency(optimizedCost)}
                                </div>
                            </article>
                        </div>

                        <div className="col-md-6 col-lg-3">
                            <article
                                className="results-stat-card results-stat-card-highlight"
                                style={{ "--stagger": 2 }}
                            >
                                <p className="results-stat-label">
                                    Monthly Savings
                                </p>

                                <div className="results-stat-value success">
                                    {formatCurrency(monthlySavings)}
                                </div>
                            </article>
                        </div>

                        <div className="col-md-6 col-lg-3">
                            <article
                                className="results-stat-card results-stat-card-highlight"
                                style={{ "--stagger": 3 }}
                            >
                                <p className="results-stat-label">
                                    Annual Savings
                                </p>

                                <div className="results-stat-value success">
                                    {formatCurrency(annualSavings)}
                                </div>
                            </article>
                        </div>
                    </div>
                </section>

                {/* COST COMPARISON */}
                <section
                    className="results-panel"
                    aria-labelledby="cost-comparison-heading"
                >
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
                        <h2
                            id="cost-comparison-heading"
                            className="results-panel-title mb-0"
                        >
                            Cost Comparison
                        </h2>

                        <span className="results-savings-badge">
                            {formatPercentage(savingsPercentage)} savings
                        </span>
                    </div>

                    <div className="results-bar-group">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="results-bar-label">
                                Current cost
                            </span>

                            <strong className="results-bar-amount">
                                {formatCurrency(currentCost)}
                            </strong>
                        </div>

                        <div
                            className="results-bar-track"
                            role="progressbar"
                            aria-label="Current monthly cost"
                            aria-valuenow={Math.round(
                                (currentCost / maxCost) * 100
                            )}
                            aria-valuemin={0}
                            aria-valuemax={100}
                        >
                            <div
                                className="results-bar-fill results-bar-current"
                                style={{
                                    width: `${(currentCost / maxCost) * 100}%`
                                }}
                            />
                        </div>
                    </div>

                    <div className="results-bar-group mb-0">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="results-bar-label">
                                Optimized cost
                            </span>

                            <strong className="results-bar-amount text-success">
                                {formatCurrency(optimizedCost)}
                            </strong>
                        </div>

                        <div
                            className="results-bar-track"
                            role="progressbar"
                            aria-label="Optimized monthly cost"
                            aria-valuenow={Math.round(
                                (optimizedCost / maxCost) * 100
                            )}
                            aria-valuemin={0}
                            aria-valuemax={100}
                        >
                            <div
                                className="results-bar-fill results-bar-optimized"
                                style={{
                                    width: `${(optimizedCost / maxCost) * 100}%`
                                }}
                            />
                        </div>
                    </div>
                </section>

                {/* WORKLOAD BREAKDOWN */}
                <section
                    className="results-panel"
                    aria-labelledby="workload-breakdown-heading"
                >
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
                        <h2
                            id="workload-breakdown-heading"
                            className="results-panel-title mb-0"
                        >
                            Workload Breakdown
                        </h2>

                        <span className="results-count-pill">
                            {successfulWorkloads} Successful / {totalWorkloads}{" "}
                            Total
                        </span>
                    </div>

                    {workloads.map((workload, index) => (
                        <article
                            className="results-workload-card"
                            key={workload.lineNumber ?? index}
                            style={{ "--stagger": Math.min(index, 6) }}
                        >
                            <div className="results-workload-header">
                                <span className="results-workload-index">
                                    {String(
                                        workload.lineNumber || index + 1
                                    ).padStart(2, "0")}
                                </span>

                                <h3 className="results-workload-name mb-0">
                                    {workload.workloadName ||
                                        workload.name ||
                                        `Workload ${index + 1}`}
                                </h3>

                                <span className="badge text-bg-success ms-auto">
                                    Calculated
                                </span>
                            </div>

                            <div className="row g-3">
                                <div className="col-md-4">
                                    <div className="results-mini-metric">
                                        <small className="results-mini-label">
                                            Current Cost
                                        </small>

                                        <div className="results-mini-value">
                                            {formatCurrency(
                                                workload.currentMonthlyCost
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="col-md-4">
                                    <div className="results-mini-metric">
                                        <small className="results-mini-label">
                                            Optimized Cost
                                        </small>

                                        <div className="results-mini-value primary">
                                            {formatCurrency(
                                                workload.optimizedMonthlyCost
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="col-md-4">
                                    <div className="results-mini-metric results-mini-metric-savings">
                                        <small className="results-mini-label">
                                            Monthly Savings
                                        </small>

                                        <div className="results-mini-value success">
                                            {formatCurrency(
                                                workload.monthlySavings
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {workload.recommendations && (
                                <div className="results-recommendation">
                                    <strong className="results-recommendation-title">
                                        Recommendations
                                    </strong>

                                    <pre className="results-json text-wrap mb-0 mt-2">
                                        {JSON.stringify(
                                            workload.recommendations,
                                            null,
                                            2
                                        )}
                                    </pre>
                                </div>
                            )}
                        </article>
                    ))}

                    {/* FAILED WORKLOADS */}
                    {errors.length > 0 && (
                        <div className="mt-4">
                            <h3 className="h5 text-danger mb-3">
                                Failed Workloads
                            </h3>

                            {errors.map((item, index) => (
                                <div
                                    className="alert alert-danger"
                                    role="alert"
                                    key={item.lineNumber ?? index}
                                >
                                    <strong>
                                        {item.workloadName ||
                                            `Workload ${item.lineNumber || index + 1}`}
                                    </strong>

                                    <p className="mb-1">
                                        {item.message ||
                                            "This workload could not be calculated."}
                                    </p>

                                    <small>
                                        Line {item.lineNumber || index + 1}
                                    </small>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* OPTIMIZATION BREAKDOWN */}
                {Object.keys(breakdown).length > 0 && (
                    <section
                        className="results-panel"
                        aria-labelledby="optimization-breakdown-heading"
                    >
                        <h2
                            id="optimization-breakdown-heading"
                            className="results-panel-title"
                        >
                            Optimization Breakdown
                        </h2>

                        <div className="table-responsive mt-3">
                            <table className="table table-bordered align-middle">
                                <thead className="table-light">
                                    <tr>
                                        <th scope="col">
                                            Optimization Lever
                                        </th>

                                        <th
                                            scope="col"
                                            className="text-end"
                                        >
                                            Monthly Savings
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {breakdownItems.map((item) => (
                                        <tr key={item.label}>
                                            <td>{item.label}</td>

                                            <td className="text-end">
                                                {formatCurrency(item.value)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>
                )}

                {/* CTA FOOTER */}
                <div className="results-cta-bar d-flex flex-wrap justify-content-between align-items-center gap-3">
                    <div>
                        <h3 className="results-cta-title mb-1">
                            Want a copy of this report?
                        </h3>

                        <p className="results-cta-desc mb-0">
                            Receive the full cost breakdown and recommendations
                            directly in your inbox.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="results-primary-btn"
                        onClick={() => navigate("/lead-capture", {
                            state: {
                                 result,
                                 calculationInput
                                }
                            })
                        }
                    >
                        Get Report by Email

                        <span
                            className="results-btn-arrow"
                            aria-hidden="true"
                        >
                            →
                        </span>
                    </button>
                </div>
            </div>
        </main>
    );
}

export default Results;
