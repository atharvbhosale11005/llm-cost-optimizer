import { useParams, Link } from "react-router-dom";
import "../styles/Report.css";

function Report() {
    const { publicId } = useParams();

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

                            <h1 id="report-heading" className="report-title">
                                Shared Optimization Report
                            </h1>
                        </div>
                    </header>

                    <div className="report-ref-box">
                        <span className="report-ref-label">
                            Report reference
                        </span>
                        <code className="report-ref-id">{publicId}</code>
                    </div>

                    <div className="report-notice" role="status">
                        <svg
                            className="report-notice-icon"
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <circle cx="12" cy="12" r="10" />
                            <path d="M12 16v-4" />
                            <path d="M12 8h.01" />
                        </svg>
                        <p className="report-notice-text mb-0">
                            The public report retrieval endpoint needs to be
                            connected before report details can be displayed.
                        </p>
                    </div>

                    <div className="report-actions">
                        <Link to="/optimizer" className="report-primary-btn">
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