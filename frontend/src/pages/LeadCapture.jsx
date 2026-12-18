
import { useState } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../services/api";
import "../styles/LeadCapture.css";

function LeadCapture() {
    const location = useLocation();

    const result = location.state?.result;
    const calculationInput = location.state?.calculationInput;

    const [formData, setFormData] = useState({
        email: "",
        company: "",
        role: ""
    });

    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [emailDelivery, setEmailDelivery] = useState(null);
    const [reportError, setReportError] = useState(false);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (submitting) {
            return;
        }

        try {
            setSubmitting(true);
            setReportError(false);

            let publicId = null;

            // Step 1: Create the public report.
            if (calculationInput) {
                const reportResponse = await api.post(
                    "/reports",
                    calculationInput
                );

                if (
                    reportResponse.status !== 201 ||
                    reportResponse.data?.success !== true ||
                    !reportResponse.data?.data?.publicId
                ) {
                    throw new Error(
                        reportResponse.data?.message ||
                        "Unable to create your optimization report."
                    );
                }

                publicId = reportResponse.data.data.publicId;
            } else if (result?.publicId) {
                // Reuse an existing public report ID if available.
                publicId = result.publicId;
            } else {
                throw new Error(
                    "Your original workload data is unavailable. Please return to the optimizer and calculate again."
                );
            }

            // Step 2: Submit the lead with the public report ID.
            const payload = {
                email: formData.email.trim(),
                company: formData.company.trim() || undefined,
                role: formData.role.trim() || undefined,
                publicId
            };

            const response = await api.post("/leads", payload);

            if (
                response.status !== 201 ||
                response.data?.success !== true
            ) {
                throw new Error(
                    response.data?.message ||
                    "Unable to submit your details."
                );
            }

            // Step 3: Read the actual email delivery status.
            setEmailDelivery(
                response.data?.data?.emailDelivery || null
            );

            setSubmitted(true);

            toast.success(
                response.data.message ||
                "Your details have been submitted successfully."
            );

        } catch (error) {
            console.error("Lead submission error:", error);

            if (error.config?.url?.includes("/reports")) {
                setReportError(true);
            }

            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to submit your details."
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
                    <div
                        className="lead-success-icon"
                        aria-hidden="true"
                    >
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

                    <span className="lead-success-pill">
                        Request Recorded
                    </span>

                    <h1
                        id="lead-success-heading"
                        className="lead-success-title"
                    >
                        Thank You!
                    </h1>

                    <p className="lead-description mb-0">
                        Your details have been submitted successfully.
                    </p>

                    {emailDelivery?.sent === true && (
                        <p className="lead-description mt-3 mb-0">
                            Your optimization report has been sent to your
                            email address.
                        </p>
                    )}

                    {emailDelivery?.sent === false && (
                        <p className="lead-description mt-3 mb-0">
                            Your details and report were saved, but email
                            delivery could not be confirmed. Please try again
                            later or contact support.
                        </p>
                    )}

                    {!emailDelivery && (
                        <p className="lead-description mt-3 mb-0">
                            Your details were saved. Email delivery status
                            is unavailable.
                        </p>
                    )}
                </section>
            </main>
        );
    }

    return (
        <main className="lead-page">
            <article
                className="lead-card"
                aria-labelledby="lead-heading"
            >
                <header className="lead-header">
                    <span className="lead-badge">
                        <span
                            className="lead-badge-dot"
                            aria-hidden="true"
                        />
                        Report Delivery
                    </span>

                    <h1 id="lead-heading" className="lead-title">
                        Get Your Optimization Report
                    </h1>

                    <p className="lead-description">
                        Enter your details to submit your request and receive
                        your optimization report by email.
                    </p>
                </header>

                <form
                    onSubmit={handleSubmit}
                    aria-labelledby="lead-heading"
                >
                    <div
                        className="lead-field"
                        style={{ "--stagger": 0 }}
                    >
                        <label
                            htmlFor="lead-email"
                            className="lead-label"
                        >
                            Email Address{" "}
                            <span
                                className="lead-required"
                                aria-hidden="true"
                            >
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
                            maxLength={255}
                            spellCheck={false}
                            value={formData.email}
                            onChange={handleChange}
                            required
                            disabled={submitting}
                        />
                    </div>

                    <div
                        className="lead-field"
                        style={{ "--stagger": 1 }}
                    >
                        <label
                            htmlFor="lead-company"
                            className="lead-label"
                        >
                            Company{" "}
                            <span className="lead-optional">
                                (Optional)
                            </span>
                        </label>

                        <input
                            id="lead-company"
                            type="text"
                            name="company"
                            className="form-control lead-input"
                            placeholder="Your company"
                            autoComplete="organization"
                            maxLength={255}
                            value={formData.company}
                            onChange={handleChange}
                            disabled={submitting}
                        />
                    </div>

                    <div
                        className="lead-field lead-field-last"
                        style={{ "--stagger": 2 }}
                    >
                        <label
                            htmlFor="lead-role"
                            className="lead-label"
                        >
                            Role{" "}
                            <span className="lead-optional">
                                (Optional)
                            </span>
                        </label>

                        <input
                            id="lead-role"
                            type="text"
                            name="role"
                            className="form-control lead-input"
                            placeholder="e.g. Developer, Founder"
                            autoComplete="organization-title"
                            maxLength={100}
                            value={formData.role}
                            onChange={handleChange}
                            disabled={submitting}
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

                        {submitting
                            ? "Creating Report & Submitting..."
                            : "Submit Details"}

                        {!submitting && (
                            <span
                                className="lead-btn-arrow"
                                aria-hidden="true"
                            >
                                →
                            </span>
                        )}
                    </button>

                    {reportError && (
                        <p className="text-danger mt-3 mb-0" role="alert">
                            Report creation failed. Your lead was not
                            submitted. Please try again.
                        </p>
                    )}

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
