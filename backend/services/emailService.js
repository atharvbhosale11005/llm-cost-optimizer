
async function sendReportEmail({ email, publicId }) {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM;

    // Email is optional. Lead capture must still work.
    if (!apiKey || !from) {
        return {
            sent: false,
            reason: "email_provider_not_configured"
        };
    }

    const baseUrl = (
        process.env.PUBLIC_API_URL || "http://localhost:5000"
    ).replace(/\/$/, "");

    const shareUrl =
        `${baseUrl}/api/reports/share/${encodeURIComponent(publicId)}`;

    const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            from,
            to: [email],
            subject: "Your LLM Cost Optimizer Report",
            html: `
                <h2>Your optimization report is ready</h2>
                <p>View your LLM cost optimization report:</p>
                <p>
                    <a href="${shareUrl}">
                        View Optimization Report
                    </a>
                </p>
            `
        })
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Resend email error: ${errorText}`);
    }

    return {
        sent: true,
        provider: "resend"
    };
}

module.exports = { sendReportEmail };
