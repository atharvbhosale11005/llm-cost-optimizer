import { useEffect, useRef } from "react";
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

function AnimatedNumber({
    value,
    prefix = "",
    suffix = "",
    duration = 950,
    delay = 260,
}) {
    const spanRef = useRef(null);
    const formattedFinal = `${prefix}${value.toLocaleString("en-US")}${suffix}`;

    useEffect(() => {
        const node = spanRef.current;
        if (
            !node ||
            typeof window === "undefined" ||
            !window.matchMedia("(prefers-reduced-motion: no-preference)").matches
        ) {
            return;
        }

        let rafId = 0;
        const format = (num) => `${prefix}${num.toLocaleString("en-US")}${suffix}`;
        node.textContent = format(0);

        const timeoutId = window.setTimeout(() => {
            const startTime = performance.now();

            const tick = (now) => {
                const progress = Math.min((now - startTime) / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 3);
                node.textContent = format(Math.round(value * eased));

                if (progress < 1) {
                    rafId = window.requestAnimationFrame(tick);
                } else {
                    node.textContent = format(value);
                }
            };

            rafId = window.requestAnimationFrame(tick);
        }, delay);

        return () => {
            window.clearTimeout(timeoutId);
            window.cancelAnimationFrame(rafId);
            node.textContent = format(value);
        };
    }, [value, prefix, suffix, duration, delay]);

    return (
        <>
            <span className="visually-hidden">{formattedFinal}</span>
            <span ref={spanRef} aria-hidden="true">
                {formattedFinal}
            </span>
        </>
    );
}

function Home() {
    const sectionRef = useRef(null);

    // Fallback scroll-reveal for browsers without native CSS scroll-driven animations
    useEffect(() => {
        const root = sectionRef.current;
        if (!root || typeof window === "undefined") return;

        const supportsViewTimeline =
            typeof CSS !== "undefined" &&
            CSS.supports("(animation-timeline: view()) and (animation-range: entry)");
        const prefersMotion = window.matchMedia(
            "(prefers-reduced-motion: no-preference)"
        ).matches;

        if (supportsViewTimeline || !prefersMotion) return;

        const targets = root.querySelectorAll("[data-scroll-reveal]");
        if (!targets.length || !("IntersectionObserver" in window)) return;

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.setAttribute("data-scroll-reveal", "visible");
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
        );

        targets.forEach((el) => {
            const rect = el.getBoundingClientRect();
            if (rect.top < window.innerHeight * 0.92) {
                el.setAttribute("data-scroll-reveal", "visible");
            } else {
                el.setAttribute("data-scroll-reveal", "pending");
                observer.observe(el);
            }
        });

        return () => {
            observer.disconnect();
            targets.forEach((el) => {
                el.setAttribute("data-scroll-reveal", "visible");
            });
        };
    }, []);

    return (
        <div className="home-page">
            <Navbar />

            <main>
                <section className="home-hero">
                    <div className="home-hero-glow" aria-hidden="true" />
                    <div className="home-hero-glow-secondary" aria-hidden="true" />
                    <div className="home-hero-grid" aria-hidden="true" />

                    <div className="container position-relative">
                        <div className="row align-items-center g-4 g-lg-5">
                            <div className="col-12 col-lg-7 home-hero-content">
                                <span
                                    className="home-badge home-enter"
                                    style={{ "--enter-delay": "0ms" }}
                                >
                                    <span className="home-badge-dot" aria-hidden="true" />
                                    Smart AI Cost Optimization
                                </span>

                                <h1
                                    className="home-title home-enter"
                                    style={{ "--enter-delay": "90ms" }}
                                >
                                    Optimize Your LLM Costs.{" "}
                                    <span className="home-title-accent">
                                        Maximize Your Savings.
                                    </span>
                                </h1>

                                <p
                                    className="home-description home-enter"
                                    style={{ "--enter-delay": "170ms" }}
                                >
                                    Analyze your AI workload, compare model
                                    pricing, and discover cost-effective
                                    alternatives without compromising response
                                    quality.
                                </p>

                                <div
                                    className="home-cta-group home-enter"
                                    style={{ "--enter-delay": "250ms" }}
                                >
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

                                <ul
                                    className="home-trust-row home-enter"
                                    style={{ "--enter-delay": "330ms" }}
                                >
                                    <li>No credit card required</li>
                                    <li className="home-trust-sep" aria-hidden="true">•</li>
                                    <li>Instant cost breakdown</li>
                                    <li className="home-trust-sep" aria-hidden="true">•</li>
                                    <li>Side-by-side model comparison</li>
                                </ul>
                            </div>

                            <div className="col-12 col-lg-5 home-preview-col">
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
                                        <div className="home-metric-row">
                                            <span className="home-metric-label">
                                                Current Monthly Cost
                                            </span>
                                            <strong className="home-metric-value">
                                                <AnimatedNumber
                                                    value={1000}
                                                    prefix="$"
                                                    duration={800}
                                                    delay={260}
                                                />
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
                                        <div className="home-metric-row">
                                            <span className="home-metric-label">
                                                Optimized Monthly Cost
                                            </span>
                                            <strong className="home-metric-value home-metric-value-optimized">
                                                <AnimatedNumber
                                                    value={650}
                                                    prefix="$"
                                                    duration={900}
                                                    delay={380}
                                                />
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
                                            <AnimatedNumber
                                                value={350}
                                                prefix="$"
                                                duration={1000}
                                                delay={460}
                                            />
                                        </div>
                                        <span className="home-savings-badge">
                                            <AnimatedNumber
                                                value={35}
                                                suffix="% Savings"
                                                duration={900}
                                                delay={520}
                                            />
                                            {" • "}
                                            <AnimatedNumber
                                                value={4200}
                                                prefix="$"
                                                suffix="/yr"
                                                duration={1050}
                                                delay={520}
                                            />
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

                <section className="home-section" ref={sectionRef}>
                    <div className="container">
                        <div
                            className="text-center home-section-header"
                            data-scroll-reveal=""
                        >
                            <span className="home-section-eyebrow">
                                Workflow
                            </span>
                            <h2 className="home-section-title">How It Works</h2>
                            <p className="home-section-subtitle">
                                Three simple steps to optimize your LLM spending.
                            </p>
                        </div>

                        <div className="home-steps-grid">
                            {STEPS.map((step, index) => (
                                <div className="home-step-slot" key={step.number}>
                                    <article
                                        className="home-feature-card"
                                        style={{ "--stagger": index }}
                                        data-scroll-reveal=""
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
                <div className="container home-footer-inner">
                    <p className="mb-0">
                        © 2026 LLM Cost Optimizer. All rights reserved.
                    </p>
                    <Link to="/optimizer" className="home-footer-link">
                        Open Optimizer
                        <span className="home-footer-arrow" aria-hidden="true">
                            →
                        </span>
                    </Link>
                </div>
            </footer>
        </div>
    );
}

export default Home;