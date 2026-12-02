import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { getToken, saveToken } from "./session.js";

const originalFetch = globalThis.fetch;
const originalLocalStorage = globalThis.localStorage;

function installStorage() {
    const values = new Map();
    globalThis.localStorage = {
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, String(value)),
        removeItem: (key) => values.delete(key),
    };
}

function response(status, body = {}) {
    return {
        status,
        ok: status >= 200 && status < 300,
        headers: { get: () => "application/json" },
        json: async () => body,
    };
}

afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalLocalStorage === undefined) {
        delete globalThis.localStorage;
    } else {
        globalThis.localStorage = originalLocalStorage;
    }
});

test("clears the stored session and notifies the app once on protected 401s", async () => {
    installStorage();
    saveToken("expired-token");
    let notifications = 0;
    const { getCurrentUser, setUnauthorizedHandler } = await import("./api.js");
    const unsetHandler = setUnauthorizedHandler(() => {
        notifications += 1;
    });
    globalThis.fetch = async () => response(401, { message: "Unauthorized" });

    const results = await Promise.allSettled([
        getCurrentUser("expired-token"),
        getCurrentUser("expired-token"),
    ]);
    assert.deepEqual(results.map((result) => result.status), ["rejected", "rejected"]);
    assert.equal(getToken(), null);
    assert.equal(notifications, 1);
    unsetHandler();
});

test("does not expire an existing session for public login failures", async () => {
    installStorage();
    saveToken("existing-token");
    let notifications = 0;
    const { login, setUnauthorizedHandler } = await import("./api.js");
    const unsetHandler = setUnauthorizedHandler(() => {
        notifications += 1;
    });
    globalThis.fetch = async () => response(401, { message: "Invalid credentials" });

    await assert.rejects(login({ username: "user", password: "wrong" }), { status: 401 });
    assert.equal(getToken(), "existing-token");
    assert.equal(notifications, 0);
    unsetHandler();
});

test("does not clear or notify when protected request succeeds", async () => {
    installStorage();
    saveToken("valid-token");
    let notifications = 0;
    const { getCurrentUser, setUnauthorizedHandler } = await import("./api.js");
    const unsetHandler = setUnauthorizedHandler(() => {
        notifications += 1;
    });
    globalThis.fetch = async () => response(200, { id: 1 });

    assert.deepEqual(await getCurrentUser("valid-token"), { id: 1 });
    assert.equal(getToken(), "valid-token");
    assert.equal(notifications, 0);
    unsetHandler();
});
