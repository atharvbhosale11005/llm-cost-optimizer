
const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");

const aiIntakeService = require("../services/aiIntakeService");

const originalParse = aiIntakeService.parseWorkloadDescription;

let server;
let baseUrl;

test.before(async () => {
    aiIntakeService.parseWorkloadDescription = async () => {
        const error = new Error("Daily AI budget exhausted.");
        error.code = "AI_DAILY_LIMIT_REACHED";
        throw error;
    };

    const intakeRoutes = require("./intakeRoutes");

    const app = express();
    app.use(express.json());
    app.use("/api/intake", intakeRoutes);

    server = app.listen(0, "127.0.0.1");

    await new Promise((resolve, reject) => {
        server.once("listening", resolve);
        server.once("error", reject);
    });

    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
    aiIntakeService.parseWorkloadDescription = originalParse;

    if (server) {
        await new Promise(resolve => server.close(resolve));
    }
});

test("returns 429 when daily AI budget is exhausted", async () => {
    const response = await fetch(`${baseUrl}/api/intake/parse`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            text: "Create a customer support chatbot."
        })
    });

    const body = await response.json();

    assert.equal(response.status, 429);
    assert.equal(body.success, false);
    assert.equal(body.code, "AI_DAILY_LIMIT_REACHED");
    assert.equal(body.aiEnabled, true);
    assert.equal(body.fallback.available, true);
    assert.equal(body.fallback.mode, "manual");
});

test("rejects empty descriptions with manual fallback", async () => {
    const response = await fetch(`${baseUrl}/api/intake/parse`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            text: "   "
        })
    });

    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.success, false);
    assert.equal(body.code, "INVALID_INPUT");
    assert.equal(body.fallback.available, true);
    assert.equal(body.fallback.mode, "manual");
});
