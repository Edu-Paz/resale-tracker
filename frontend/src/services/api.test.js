import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { clearToken, getToken, saveToken } from "./session.js";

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

test("deletes the authenticated user's account using the documented endpoint", async () => {
    installStorage();
    saveToken("valid-token");
    const { deleteUser } = await import("./api.js");
    let request;
    globalThis.fetch = async (url, options) => {
        request = { url, options };
        return {
            status: 204,
            ok: true,
            headers: { get: () => "" },
        };
    };

    assert.equal(await deleteUser("valid-token", 7), null);
    assert.equal(request.url, "http://localhost:8080/users/7");
    assert.equal(request.options.method, "DELETE");
    assert.equal(request.options.headers.Authorization, "Bearer valid-token");
});

test("keeps the session active when a protected request is forbidden", async () => {
    installStorage();
    saveToken("valid-token");
    let notifications = 0;
    const { getCurrentUser, setUnauthorizedHandler } = await import("./api.js");
    const unsetHandler = setUnauthorizedHandler(() => {
        notifications += 1;
    });
    globalThis.fetch = async () => response(403, { message: "Forbidden" });

    await assert.rejects(getCurrentUser("valid-token"), { status: 403 });
    assert.equal(getToken(), "valid-token");
    assert.equal(notifications, 0);
    unsetHandler();
});

test("session helpers save, read, and clear the token", () => {
    installStorage();
    saveToken("session-token");
    assert.equal(getToken(), "session-token");

    clearToken();
    assert.equal(getToken(), null);
});

test("translates backend validation messages into clear Portuguese", async () => {
    const { ApiError } = await import("./api.js");

    assert.equal(
        new ApiError(400, "Buy price must be positive").message,
        "O preço de compra deve ser maior que zero.",
    );
    assert.equal(
        new ApiError(422, "Sell date cannot be before buy date").message,
        "A data de venda não pode ser anterior à data de compra.",
    );
    assert.equal(
        new ApiError(400, "Name is mandatory").message,
        "Informe um nome com pelo menos um caractere visível.",
    );
    assert.match(new ApiError(422, "Unexpected English backend text").message, /dados informados/);
});
