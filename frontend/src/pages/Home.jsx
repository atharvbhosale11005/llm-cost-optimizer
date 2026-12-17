import { Link } from "react-router-dom";
import Navbar from "../component/Navbar";
import "../styles/Home.css";

const STEPS = [
    {
        number: "01",
        title: "Enter Workload",
        description:
            "Add your current AI models, request volumes, and average input/output token usage.",
        icon: (
            <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
        ),
    },
    {
        number: "02",
        title: "Analyze Costs",
        description:
            "Compare model pricing across providers and uncover routing or prompt optimization opportunities.",
        icon: (
            <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <path d="M3 3v18h18" />
                <path d="m19 9-5 5-4-4-3 3" />
            </svg>
        ),
    },
    {
        number: "03",
        title: "View Savings",
        description:
            "Review tailored model recommendations and your projected monthly and annual cost reductions.",
        icon: (
            <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <path d="M12 2v20" />
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
        ),
    },
];

function Home() {
    return (
        <div className="home-page">
            <Navbar />

            <main>
                <section className="home-hero">
                    <div className="home-hero-glow" aria-hidden="true" />

                    <div className="container position-relative">
                        <div className="row align-items-center g-5">
                            <div className="col-lg-7 home-hero-content">
                                <span className="home-badge">
                                    <span className="home-badge-dot" aria-hidden="true" />
                                    Smart AI Cost Optimization
                                </span>

                                <h1 className="home-title">
                                    Optimize Your LLM Costs.{" "}
                                    <span>Maximize Your Savings.</span>
                                </h1>

                                <p className="home-description">
                                    Analyze your AI workload, compare model
                                    pricing, and discover cost-effective
                                    alternatives without compromising response
                                    quality.
                                </p>

                                <div className="d-flex flex-wrap gap-3">
                                    <Link
                                        to="/optimizer"
                                        className="home-primary-btn"
                                    >
                                        Start Optimization
                                        <span className="home-btn-arrow" aria-hidden="true">
                                            →
                                        </span>
                                    </Link>

                                    <Link
                                        to="/optimizer"
                                        className="home-secondary-btn"
                                    >
                                        Try AI Intake
                                    </Link>
                                </div>

                                <div className="home-trust-row">
                                    <span>No credit card required</span>
                                    <span className="home-trust-sep" aria-hidden="true">•</span>
                                    <span>Instant cost breakdown</span>
                                    <span className="home-trust-sep" aria-hidden="true">•</span>
                                    <span>Side-by-side model comparison</span>
                                </div>
                            </div>

                            <div className="col-lg-5">
                                <div className="home-preview">
                                    <div className="home-preview-header">
                                        <h2 className="home-preview-heading">
                                            LLM Cost Optimization
                                        </h2>
                                        <span className="home-preview-pill">
                                            Sample Workload
                                        </span>
                                    </div>

                                    <div className="home-metric">
                                        <div className="d-flex justify-content-between align-items-center">
                                            <span className="home-metric-label">
                                                Current Monthly Cost
                                            </span>
                                            <strong className="home-metric-value">
                                                $1,000
                                            </strong>
                                        </div>
                                        <div
                                            className="home-bar-track"
                                            role="progressbar"
                                            aria-label="Current monthly cost baseline"
                                            aria-valuenow={100}
                                            aria-valuemin={0}
                                            aria-valuemax={100}
                                        >
                                            <div className="home-bar-fill home-bar-current" />
                                        </div>
                                    </div>

                                    <div className="home-metric">
                                        <div className="d-flex justify-content-between align-items-center">
                                            <span className="home-metric-label">
                                                Optimized Monthly Cost
                                            </span>
                                            <strong className="home-metric-value text-success">
                                                $650
                                            </strong>
                                        </div>
                                        <div
                                            className="home-bar-track"
                                            role="progressbar"
                                            aria-label="Optimized monthly cost"
                                            aria-valuenow={65}
                                            aria-valuemin={0}
                                            aria-valuemax={100}
                                        >
                                            <div className="home-bar-fill home-bar-optimized" />
                                        </div>
                                    </div>

                                    <div className="home-savings-box">
                                        <p className="home-savings-label">
                                            Potential Monthly Savings
                                        </p>
                                        <div className="home-preview-value">
                                            $350
                                        </div>
                                        <span className="home-savings-badge">
                                            35% Savings • $4,200/yr
                                        </span>
                                    </div>

                                    <p className="home-preview-note">
                                        Illustrative example — actual savings
                                        depend on your workload and pricing.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="home-section">
                    <div className="container">
                        <div className="text-center home-section-header">
                            <span className="home-section-eyebrow">
                                Workflow
                            </span>
                            <h2 className="home-section-title">How It Works</h2>
                            <p className="home-section-subtitle">
                                Three simple steps to optimize your LLM spending.
                            </p>
                        </div>

                        <div className="row g-4">
                            {STEPS.map((step, index) => (
                                <div className="col-md-4" key={step.number}>
                                    <article
                                        className="home-feature-card"
                                        style={{ "--stagger": index }}
                                    >
                                        <div className="home-feature-top">
                                            <div className="home-feature-icon">
                                                {step.icon}
                                            </div>
                                            <span className="home-step-num">
                                                {step.number}
                                            </span>
                                        </div>

                                        <h3 className="home-feature-title">
                                            {step.title}
                                        </h3>
                                        <p className="home-feature-desc">
                                            {step.description}
                                        </p>
                                    </article>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            </main>

            <footer className="home-footer">
                <div className="container d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2">
                    <p className="mb-0">
                        © 2026 LLM Cost Optimizer. All rights reserved.
                    </p>
                    <Link to="/optimizer" className="home-footer-link">
                        Open Optimizer
                    </Link>
                </div>
            </footer>
        </div>
    );
}

export default Home;