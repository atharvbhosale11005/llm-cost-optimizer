
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../services/api";
import "../styles/Report.css";

function formatCurrency(value) {
    const amount = Number(value);

    if (!Number.isFinite(amount)) {
        return "$0.00";
    }

    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
}

function formatPercentage(value) {
    const percentage = Number(value);

    if (!Number.isFinite(percentage)) {
        return "0.00%";
    }

    return `${percentage.toFixed(2)}%`;
}

function getErrorMessage(error) {
    return (
        error.response?.data?.message ||
        error.message ||
        "Unable to retrieve the optimization report."
    );
}

function Report() {
    const { publicId } = useParams();

    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let isMounted = true;

        const fetchReport = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await api.get(
                    `/reports/${encodeURIComponent(publicId)}`
                );

                if (!response.data?.success || !response.data?.data?.report) {
                    throw new Error(
                        "The report response is invalid."
                    );
                }

                if (isMounted) {
                    setReport(response.data.data);
                }
            } catch (err) {
                if (isMounted) {
                    setError(getErrorMessage(err));
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        if (publicId) {
            fetchReport();
        } else {
            setError("Report reference is missing.");
            setLoading(false);
        }

        return () => {
            isMounted = false;
        };
    }, [publicId]);

    const reportData = report?.report;

    const isPartial =
        reportData?.hasFailures === true;

    const workloads =
        Array.isArray(reportData?.workloads)
            ? reportData.workloads
            : [];

    const failedLines =
        Array.isArray(reportData?.errors)
            ? reportData.errors
            : [];

    const breakdown =
        reportData?.optimizationBreakdown || {};

    return (
        <main className="report-page">
            <div className="container py-5 report-container">
                <article
                    className="report-card mx-auto"
                    aria-labelledby="report-heading"
                >
                    <header className="report-card-header">
                        <div className="report-icon" aria-hidden="true">
                            <svg
                                width="24"
                                height="24"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                <path d="M14 2v6h6" />
                                <path d="M16 13H8" />
                                <path d="M16 17H8" />
                                <path d="M10 9H8" />
                            </svg>
                        </div>

                        <div className="report-header-text">
                            <span className="report-badge">
                                <span
                                    className="report-badge-dot"
                                    aria-hidden="true"
                                />
                                Shared Report
                            </span>

                            <h1
                                id="report-heading"
                                className="report-title"
                            >
                                Shared Optimization Report
                            </h1>
                        </div>
                    </header>

                    <div className="report-ref-box">
                        <span className="report-ref-label">
                            Report reference
                        </span>

                        <code className="report-ref-id">
                            {publicId}
                        </code>
                    </div>

                    {loading && (
                        <div
                            className="report-notice"
                            role="status"
                        >
                            <div
                                className="spinner-border spinner-border-sm me-2"
                                aria-hidden="true"
                            />
                            <p className="report-notice-text mb-0">
                                Loading optimization report...
                            </p>
                        </div>
                    )}

                    {!loading && error && (
                        <div
                            className="alert alert-danger"
                            role="alert"
                        >
                            <h2 className="h6">
                                Unable to load report
                            </h2>

                            <p className="mb-0">
                                {error}
                            </p>
                        </div>
                    )}

                    {!loading && !error && reportData && (
                        <>
                            {isPartial && (
                                <div
                                    className="alert alert-warning"
                                    role="alert"
                                >
                                    <h2 className="h6">
                                        Partial optimization results
                                    </h2>

                                    <p className="mb-1">
                                        {reportData.successfulWorkloads} of{" "}
                                        {reportData.totalWorkloads} workloads
                                        were calculated successfully.
                                    </p>

                                    <p className="mb-0">
                                        The savings displayed below apply
                                        only to successfully calculated
                                        workloads, not all submitted
                                        workloads.
                                    </p>
                                </div>
                            )}

                            <section className="report-results">
                                <h2 className="h5 mb-3">
                                    Optimization Summary
                                </h2>

                                <div className="row g-3">
                                    <div className="col-md-6">
                                        <div className="card h-100">
                                            <div className="card-body">
                                                <p className="text-muted mb-1">
                                                    Current Monthly Cost
                                                </p>

                                                <h3 className="h4 mb-0">
                                                    {formatCurrency(
                                                        reportData.currentMonthlyCost
                                                    )}
                                                </h3>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="col-md-6">
                                        <div className="card h-100">
                                            <div className="card-body">
                                                <p className="text-muted mb-1">
                                                    Optimized Monthly Cost
                                                </p>

                                                <h3 className="h4 mb-0">
                                                    {formatCurrency(
                                                        reportData.optimizedMonthlyCost
                                                    )}
                                                </h3>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="col-md-6">
                                        <div className="card h-100">
                                            <div className="card-body">
                                                <p className="text-muted mb-1">
                                                    Estimated Monthly Savings
                                                </p>

                                                <h3 className="h4 text-success mb-0">
                                                    {formatCurrency(
                                                        reportData.monthlySavings
                                                    )}
                                                </h3>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="col-md-6">
                                        <div className="card h-100">
                                            <div className="card-body">
                                                <p className="text-muted mb-1">
                                                    Estimated Annual Savings
                                                </p>

                                                <h3 className="h4 text-success mb-0">
                                                    {formatCurrency(
                                                        reportData.annualSavings
                                                    )}
                                                </h3>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="col-md-6">
                                        <div className="card h-100">
                                            <div className="card-body">
                                                <p className="text-muted mb-1">
                                                    Savings Percentage
                                                </p>

                                                <h3 className="h4 mb-0">
                                                    {formatPercentage(
                                                        reportData.savingsPercentage
                                                    )}
                                                </h3>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="col-md-6">
                                        <div className="card h-100">
                                            <div className="card-body">
                                                <p className="text-muted mb-1">
                                                    Meterline Discount
                                                </p>

                                                <h3 className="h4 mb-0">
                                                    {formatCurrency(
                                                        reportData.meterlineDiscount
                                                    )}
                                                </h3>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            <hr className="my-4" />

                            <section>
                                <h2 className="h5 mb-3">
                                    Optimization Breakdown
                                </h2>

                                <div className="table-responsive">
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
                                            <tr>
                                                <td>Model Downgrade</td>
                                                <td className="text-end">
                                                    {formatCurrency(
                                                        breakdown.modelDowngradeSavings
                                                    )}
                                                </td>
                                            </tr>

                                            <tr>
                                                <td>Intelligent Routing</td>
                                                <td className="text-end">
                                                    {formatCurrency(
                                                        breakdown.routingSavings
                                                    )}
                                                </td>
                                            </tr>

                                            <tr>
                                                <td>Batch Processing</td>
                                                <td className="text-end">
                                                    {formatCurrency(
                                                        breakdown.batchSavings
                                                    )}
                                                </td>
                                            </tr>

                                            <tr>
                                                <td>Prompt Caching</td>
                                                <td className="text-end">
                                                    {formatCurrency(
                                                        breakdown.cachingSavings
                                                    )}
                                                </td>
                                            </tr>

                                            <tr>
                                                <td>Meterline Discount</td>
                                                <td className="text-end">
                                                    {formatCurrency(
                                                        breakdown.meterlineDiscount ??
                                                        reportData.meterlineDiscount
                                                    )}
                                                </td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </section>

                            {workloads.length > 0 && (
                                <>
                                    <hr className="my-4" />

                                    <section>
                                        <h2 className="h5 mb-3">
                                            Successful Workloads
                                        </h2>

                                        {workloads.map((item, index) => (
                                            <div
                                                className="card mb-3"
                                                key={
                                                    item.lineNumber ??
                                                    index
                                                }
                                            >
                                                <div className="card-body">
                                                    <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
                                                        <div>
                                                            <h3 className="h6 mb-1">
                                                                {item.workloadName ||
                                                                    `Workload ${item.lineNumber || index + 1}`}
                                                            </h3>

                                                            <small className="text-muted">
                                                                Line{" "}
                                                                {item.lineNumber ||
                                                                    index + 1}
                                                            </small>
                                                        </div>

                                                        <span className="badge text-bg-success">
                                                            Calculated
                                                        </span>
                                                    </div>

                                                    <div className="row mt-3 g-3">
                                                        <div className="col-md-4">
                                                            <small className="text-muted">
                                                                Current Cost
                                                            </small>

                                                            <p className="mb-0 fw-semibold">
                                                                {formatCurrency(
                                                                    item.currentMonthlyCost
                                                                )}
                                                            </p>
                                                        </div>

                                                        <div className="col-md-4">
                                                            <small className="text-muted">
                                                                Optimized Cost
                                                            </small>

                                                            <p className="mb-0 fw-semibold">
                                                                {formatCurrency(
                                                                    item.optimizedMonthlyCost
                                                                )}
                                                            </p>
                                                        </div>

                                                        <div className="col-md-4">
                                                            <small className="text-muted">
                                                                Monthly Savings
                                                            </small>

                                                            <p className="mb-0 fw-semibold text-success">
                                                                {formatCurrency(
                                                                    item.monthlySavings
                                                                )}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </section>
                                </>
                            )}

                            {failedLines.length > 0 && (
                                <>
                                    <hr className="my-4" />

                                    <section>
                                        <h2 className="h5 text-danger mb-3">
                                            Workloads That Could Not Be Calculated
                                        </h2>

                                        {failedLines.map((item, index) => (
                                            <div
                                                className="alert alert-danger"
                                                role="alert"
                                                key={
                                                    item.lineNumber ??
                                                    index
                                                }
                                            >
                                                <h3 className="h6 mb-1">
                                                    {item.workloadName ||
                                                        `Workload ${item.lineNumber || index + 1}`}
                                                </h3>

                                                <p className="mb-0">
                                                    {item.message ||
                                                        "Unable to calculate this workload."}
                                                </p>

                                                <small>
                                                    Line{" "}
                                                    {item.lineNumber ||
                                                        index + 1}
                                                </small>
                                            </div>
                                        ))}
                                    </section>
                                </>
                            )}

                            <div className="report-notice mt-4">
                                <p className="report-notice-text mb-0">
                                    {isPartial
                                        ? "This report contains partial results. Review the failed workload lines before relying on the aggregate savings."
                                        : "This report contains the completed optimization results for the submitted workload."}
                                </p>
                            </div>
                        </>
                    )}

                    <div className="report-actions mt-4">
                        <Link
                            to="/optimizer"
                            className="report-primary-btn"
                        >
                            Create an Optimization Report

                            <span
                                className="report-btn-arrow"
                                aria-hidden="true"
                            >
                                →
                            </span>
                        </Link>
                    </div>
                </article>
            </div>
        </main>
    );
}

export default Report;
