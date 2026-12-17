import { useLocation, useNavigate } from "react-router-dom";
import "../styles/Result.css";

function formatCurrency(value) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 2
    }).format(Number(value) || 0);
}

function Results() {
    const location = useLocation();
    const navigate = useNavigate();
    const result = location.state?.result;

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

    const workloads = result.workloads || [result];
    const currentCost = Number(result.currentMonthlyCost) || 0;
    const optimizedCost = Number(result.optimizedMonthlyCost) || 0;
    const monthlySavings = Number(result.monthlySavings) || 0;
    const annualSavings = Number(result.annualSavings) || monthlySavings * 12;
    const savingsPercentage = Number(result.savingsPercentage) || 0;

    const maxCost = Math.max(currentCost, optimizedCost, 1);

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
                                per month ({savingsPercentage.toFixed(2)}%)
                            </h2>
                            <p className="results-meterline-desc mb-0">
                                Reducing monthly spend from{" "}
                                <strong>{formatCurrency(currentCost)}</strong> to{" "}
                                <strong>{formatCurrency(optimizedCost)}</strong>{" "}
                                unlocks{" "}
                                <strong>{formatCurrency(annualSavings)}</strong>{" "}
                                in estimated annual savings.
                            </p>
                        </div>

                        <div className="col-md-4 text-md-end">
                            <div className="results-meterline-pill">
                                {savingsPercentage.toFixed(2)}% Cost Reduction
                            </div>
                        </div>
                    </div>
                </section>

                {/* KPI STAT CARDS */}
                <section aria-label="Key financial metrics" className="mb-4">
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
                            {savingsPercentage.toFixed(2)}% savings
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
                            aria-valuenow={Math.round((currentCost / maxCost) * 100)}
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
                            aria-valuenow={Math.round((optimizedCost / maxCost) * 100)}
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
                            {workloads.length}{" "}
                            {workloads.length === 1 ? "Workload" : "Workloads"}
                        </span>
                    </div>

                    {workloads.map((workload, index) => (
                        <article
                            className="results-workload-card"
                            key={index}
                            style={{ "--stagger": Math.min(index, 6) }}
                        >
                            <div className="results-workload-header">
                                <span className="results-workload-index">
                                    {String(index + 1).padStart(2, "0")}
                                </span>
                                <h3 className="results-workload-name mb-0">
                                    {workload.workloadName ||
                                        workload.name ||
                                        `Workload ${index + 1}`}
                                </h3>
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
                </section>

                {/* OPTIMIZATION BREAKDOWN */}
                {result.optimizationBreakdown && (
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
                        <pre className="results-json results-json-panel text-wrap mb-0">
                            {JSON.stringify(
                                result.optimizationBreakdown,
                                null,
                                2
                            )}
                        </pre>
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
                        onClick={() =>
                            navigate("/lead-capture", {
                                state: { result }
                            })
                        }
                    >
                        Get Report by Email
                        <span className="results-btn-arrow" aria-hidden="true">
                            →
                        </span>
                    </button>
                </div>
            </div>
        </main>
    );
}

export default Results;