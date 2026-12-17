import { useState } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../services/api";
import "../styles/LeadCapture.css";

function LeadCapture() {
    const location = useLocation();
    const result = location.state?.result;

    const [formData, setFormData] = useState({
        email: "",
        company: "",
        role: ""
    });

    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const handleChange = (event) => {
        setFormData({
            ...formData,
            [event.target.name]: event.target.value
        });
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        try {
            setSubmitting(true);

            const payload = {
                email: formData.email.trim(),
                company: formData.company.trim() || undefined,
                role: formData.role.trim() || undefined
            };

            // Include a public report ID only when one is supplied by the backend.
            if (result?.publicId) {
                payload.publicId = result.publicId;
            }

            const response = await api.post("/leads", payload);

            if (response.status === 201 || response.data.success) {
                setSubmitted(true);
                toast.success(
                    response.data.message || "Your details have been submitted."
                );
            }
        } catch (error) {
            toast.error(
                error.response?.data?.message || "Unable to submit your details."
            );
        } finally {
            setSubmitting(false);
        }
    };

    if (submitted) {
        return (
            <main className="lead-page">
                <section
                    className="lead-card lead-success"
                    role="status"
                    aria-live="polite"
                    aria-labelledby="lead-success-heading"
                >
                    <div className="lead-success-icon" aria-hidden="true">
                        <svg
                            width="30"
                            height="30"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M20 6 9 17l-5-5" />
                        </svg>
                    </div>

                    <span className="lead-success-pill">Request Recorded</span>

                    <h1 id="lead-success-heading" className="lead-success-title">
                        Thank You!
                    </h1>

                    <p className="lead-description mb-0">
                        Your details have been submitted successfully. If report
                        delivery was requested, check your email.
                    </p>
                </section>
            </main>
        );
    }

    return (
        <main className="lead-page">
            <article className="lead-card" aria-labelledby="lead-heading">
                <header className="lead-header">
                    <span className="lead-badge">
                        <span className="lead-badge-dot" aria-hidden="true" />
                        Report Delivery
                    </span>

                    <h1 id="lead-heading" className="lead-title">
                        Get Your Optimization Report
                    </h1>

                    <p className="lead-description">
                        Enter your details to submit your request and receive
                        report delivery when a report is available.
                    </p>
                </header>

                <form onSubmit={handleSubmit} aria-labelledby="lead-heading">
                    <div
                        className="lead-field"
                        style={{ "--stagger": 0 }}
                    >
                        <label htmlFor="lead-email" className="lead-label">
                            Email Address{" "}
                            <span className="lead-required" aria-hidden="true">
                                *
                            </span>
                        </label>
                        <input
                            id="lead-email"
                            type="email"
                            name="email"
                            className="form-control lead-input"
                            placeholder="you@example.com"
                            autoComplete="email"
                            inputMode="email"
                            spellCheck={false}
                            value={formData.email}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div
                        className="lead-field"
                        style={{ "--stagger": 1 }}
                    >
                        <label htmlFor="lead-company" className="lead-label">
                            Company{" "}
                            <span className="lead-optional">(Optional)</span>
                        </label>
                        <input
                            id="lead-company"
                            type="text"
                            name="company"
                            className="form-control lead-input"
                            placeholder="Your company"
                            autoComplete="organization"
                            value={formData.company}
                            onChange={handleChange}
                        />
                    </div>

                    <div
                        className="lead-field lead-field-last"
                        style={{ "--stagger": 2 }}
                    >
                        <label htmlFor="lead-role" className="lead-label">
                            Role{" "}
                            <span className="lead-optional">(Optional)</span>
                        </label>
                        <input
                            id="lead-role"
                            type="text"
                            name="role"
                            className="form-control lead-input"
                            placeholder="e.g. Developer, Founder"
                            autoComplete="organization-title"
                            value={formData.role}
                            onChange={handleChange}
                        />
                    </div>

                    <button
                        type="submit"
                        className="lead-submit"
                        disabled={submitting}
                    >
                        {submitting && (
                            <span
                                className="spinner-border spinner-border-sm"
                                aria-hidden="true"
                            />
                        )}
                        {submitting ? "Submitting..." : "Submit Details"}
                        {!submitting && (
                            <span className="lead-btn-arrow" aria-hidden="true">
                                →
                            </span>
                        )}
                    </button>

                    <p className="lead-privacy-note mb-0">
                        Your details are used solely to deliver your cost
                        optimization report.
                    </p>
                </form>
            </article>
        </main>
    );
}

export default LeadCapture;