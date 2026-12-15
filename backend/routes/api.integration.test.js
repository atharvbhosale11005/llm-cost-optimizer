process.env.NODE_ENV = "test";
const test = require("node:test");
const assert = require("node:assert/strict");

const app = require("../index");
const pool = require("../config/db");

let server;
let baseUrl;
let modelId;
let publicReportId;
let expiredReportId;

const createdReportIds = [];
const createdLeadIds = [];

const date = new Date().toISOString().slice(0, 10);

// Reusable report request payload
function createReportPayload() {
    return {
        currentModelId: modelId,
        workload: {
            requestsPerMonth: 100000,
            inputTokensPerRequest: 1000,
            outputTokensPerRequest: 500
        },
        taskType: "chat",
        qualityRequirement: "cheapest_that_works",
        routingShare: 0,
        batchShare: 0,
        cacheOptions: null,
        pricingOptions: {
            pricingTier: "standard",
            date
        }
    };
}

// Start test server and find a suitable model
test.before(async () => {
    server = app.listen(0);

    await new Promise((resolve, reject) => {
        server.once("listening", resolve);
        server.once("error", reject);
    });

    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;

    const result = await pool.query(
        `
        SELECT m.id
        FROM models m
        JOIN model_task_tiers mt
            ON mt.model_id = m.id
        JOIN pricing p
            ON p.model_id = m.id
        WHERE m.is_active = TRUE
          AND mt.task_type = 'chat'
          AND p.pricing_tier = 'standard'
          AND p.effective_from <= $1
          AND (
              p.effective_to IS NULL
              OR p.effective_to >= $1
          )
        ORDER BY
            (
                p.input_price_per_million +
                p.output_price_per_million
            ) DESC
        LIMIT 1
        `,
        [date]
    );

    assert.ok(
        result.rows.length > 0,
        "No suitable test model found."
    );

    modelId = result.rows[0].id;
});

// =====================================================
// MODEL API TESTS
// =====================================================

test("GET /api/models returns active models", async () => {
    const response = await fetch(`${baseUrl}/api/models`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data));
    assert.ok(body.count > 0);
});

test("GET /api/models/:id/pricing returns model pricing", async () => {
    const response = await fetch(
        `${baseUrl}/api/models/${modelId}/pricing?date=${date}`
    );

    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.model.id, modelId);
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.length > 0);
});

test("GET /api/models/:id/pricing returns 404 for unknown model", async () => {
    const response = await fetch(
        `${baseUrl}/api/models/00000000-0000-0000-0000-000000000000/pricing`
    );

    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.success, false);
});

// =====================================================
// WORKLOAD API TESTS
// =====================================================

test("POST /api/workloads/calculate returns optimization report", async () => {
    const response = await fetch(
        `${baseUrl}/api/workloads/calculate`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(createReportPayload())
        }
    );

    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.ok(body.data.currentMonthlyCost >= 0);
    assert.ok(body.data.optimizedMonthlyCost >= 0);
    assert.ok(Number.isFinite(body.data.monthlySavings));
    assert.ok(Array.isArray(body.data.recommendations));
});

test("POST /api/workloads/calculate rejects missing fields", async () => {
    const response = await fetch(
        `${baseUrl}/api/workloads/calculate`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({})
        }
    );

    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.success, false);
});

test("POST /api/workloads/calculate rejects invalid task type", async () => {
    const response = await fetch(
        `${baseUrl}/api/workloads/calculate`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                currentModelId: modelId,
                workload: {
                    requestsPerMonth: 100,
                    inputTokensPerRequest: 100,
                    outputTokensPerRequest: 100
                },
                taskType: "invalid_task",
                qualityRequirement: "cheapest_that_works"
            })
        }
    );

    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.success, false);
});

// =====================================================
// REPORT API TESTS
// =====================================================

test("POST /api/reports creates and saves a public report", async () => {
    const response = await fetch(`${baseUrl}/api/reports`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(createReportPayload())
    });

    const body = await response.json();

    assert.equal(response.status, 201);
    assert.equal(body.success, true);
    assert.ok(body.data.publicId);
    assert.ok(body.data.report);
    assert.ok(body.data.shareUrl);

    publicReportId = body.data.publicId;

    const saved = await pool.query(
        `
        SELECT id
        FROM optimization_reports
        WHERE public_id = $1
        `,
        [publicReportId]
    );

    assert.equal(saved.rows.length, 1);

    createdReportIds.push(saved.rows[0].id);
});

test("GET /api/reports/:publicId retrieves the saved report", async () => {
    assert.ok(
        publicReportId,
        "A public report must be created first."
    );

    const response = await fetch(
        `${baseUrl}/api/reports/${publicReportId}`
    );

    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.publicId, publicReportId);
    assert.ok(body.data.report);
    assert.ok(
        Number.isFinite(body.data.report.currentMonthlyCost)
    );
});

test("GET /api/reports/:publicId rejects an invalid UUID", async () => {
    const response = await fetch(
        `${baseUrl}/api/reports/invalid-report-id`
    );

    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.success, false);
});

test("GET /api/reports/:publicId rejects a nonexistent report", async () => {
    const response = await fetch(
        `${baseUrl}/api/reports/00000000-0000-4000-8000-000000000000`
    );

    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.success, false);
});

test("Public report does not expose lead information", async () => {
    const response = await fetch(
        `${baseUrl}/api/reports/${publicReportId}`
    );

    const body = await response.json();

    assert.equal(response.status, 200);

    const report = body.data.report;

    assert.equal(
        Object.prototype.hasOwnProperty.call(report, "email"),
        false
    );

    assert.equal(
        Object.prototype.hasOwnProperty.call(report, "company"),
        false
    );

    const reportText = JSON.stringify(report).toLowerCase();

    assert.equal(
        reportText.includes("test@example.com"),
        false
    );
});

// =====================================================
// LEAD API TESTS
// =====================================================

test("POST /api/leads saves a lead linked to a public report", async () => {
    const email = `integration-${Date.now()}@example.com`;

    const response = await fetch(`${baseUrl}/api/leads`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            email,
            company: "Integration Test Company",
            role: "Developer",
            spendBand: "$500-$1000",
            publicId: publicReportId
        })
    });

    const body = await response.json();

    assert.equal(response.status, 201);
    assert.equal(body.success, true);
    assert.ok(body.data.leadId);

    createdLeadIds.push(body.data.leadId);

    const saved = await pool.query(
        `
        SELECT report_id
        FROM leads
        WHERE id = $1
        `,
        [body.data.leadId]
    );

    assert.equal(saved.rows.length, 1);
    assert.equal(
        saved.rows[0].report_id,
        createdReportIds[0]
    );
});

test("POST /api/leads rejects an invalid email", async () => {
    const response = await fetch(`${baseUrl}/api/leads`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            email: "invalid-email",
            publicId: publicReportId
        })
    });

    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.success, false);
});

test("POST /api/leads rejects a nonexistent report", async () => {
    const response = await fetch(`${baseUrl}/api/leads`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            email: "missing-report@example.com",
            publicId: "00000000-0000-4000-8000-000000000000"
        })
    });

    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.success, false);
});

test("POST /api/leads rejects an expired report", async () => {
    const expiredResult = await pool.query(
        `
        INSERT INTO optimization_reports (
            report_data,
            expires_at
        )
        VALUES ($1::jsonb, NOW() - INTERVAL '1 day')
        RETURNING id, public_id
        `,
        [JSON.stringify({ test: true })]
    );

    expiredReportId = expiredResult.rows[0].public_id;

    createdReportIds.push(expiredResult.rows[0].id);

    const response = await fetch(`${baseUrl}/api/leads`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            email: "expired-report@example.com",
            publicId: expiredReportId
        })
    });

    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.success, false);
});

test("POST /api/leads saves a lead without an associated report", async () => {
    const email = `standalone-${Date.now()}@example.com`;

    const response = await fetch(`${baseUrl}/api/leads`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            email
        })
    });

    const body = await response.json();

    assert.equal(response.status, 201);
    assert.equal(body.success, true);
    assert.ok(body.data.leadId);

    createdLeadIds.push(body.data.leadId);

    const saved = await pool.query(
        `
        SELECT report_id
        FROM leads
        WHERE id = $1
        `,
        [body.data.leadId]
    );

    assert.equal(saved.rows.length, 1);
    assert.equal(saved.rows[0].report_id, null);
});

// =====================================================
// CLEANUP
// =====================================================

test.after(async () => {
    try {
        // Remove test leads first because they reference reports.
        if (createdLeadIds.length > 0) {
            await pool.query(
                `
                DELETE FROM leads
                WHERE id = ANY($1::uuid[])
                `,
                [createdLeadIds]
            );
        }

        // Remove test reports.
        if (createdReportIds.length > 0) {
            await pool.query(
                `
                DELETE FROM optimization_reports
                WHERE id = ANY($1::uuid[])
                `,
                [createdReportIds]
            );
        }
    } finally {
        // Close the test server.
        if (server) {
            await new Promise((resolve, reject) => {
                server.close((error) => {
                    if (error) reject(error);
                    else resolve();
                });
            });
        }

        // Close PostgreSQL pool.
        await pool.end();
    }
});
