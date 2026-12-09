import { clearToken, getToken } from "./session.js";

const API_URL = (import.meta.env?.VITE_API_URL || "http://localhost:8080").replace(/\/+$/, "");
let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
    unauthorizedHandler = handler;
    return () => {
        if (unauthorizedHandler === handler) unauthorizedHandler = null;
    };
}

export class ApiError extends Error {
    constructor(status, message) {
        super(getFriendlyErrorMessage(status, message));
        this.name = "ApiError";
        this.status = status;
    }
}

function getFriendlyErrorMessage(status, message) {
    const rawMessage = typeof message === "string" ? message.trim() : "";
    const normalized = rawMessage.toLowerCase();

    if (/sell date cannot be before buy date|sell date.*before.*buy date/.test(normalized)) {
        return "A data de venda não pode ser anterior à data de compra.";
    }
    if (/buy date cannot be in the future/.test(normalized)) {
        return "A data de compra não pode ser futura.";
    }
    if (/sell date cannot be in the future/.test(normalized)) {
        return "A data de venda não pode ser futura.";
    }
    if (/buy price must be positive/.test(normalized)) {
        return "O preço de compra deve ser maior que zero.";
    }
    if (/sell price must be positive/.test(normalized)) {
        return "O preço de venda deve ser maior que zero.";
    }
    if (/amount must be positive/.test(normalized)) {
        return "O valor do gasto deve ser maior que zero.";
    }
    if (/amount is mandatory/.test(normalized)) {
        return "Informe o valor do gasto.";
    }
    if (/name is mandatory|category name cannot be blank|name cannot be blank/.test(normalized)) {
        return "Informe um nome com pelo menos um caractere visível.";
    }
    if (/username must be between 3 and 20 characters/.test(normalized)) {
        return "O nome de usuário deve ter entre 3 e 20 caracteres.";
    }
    if (/username cannot be blank/.test(normalized)) {
        return "Informe um nome de usuário com pelo menos um caractere visível.";
    }
    if (/invalid credentials|bad credentials/.test(normalized)) {
        return "Usuário ou senha inválidos.";
    }
    if (/the request could not be completed because it conflicts with stored data/.test(normalized)) {
        return "Não foi possível concluir a operação porque os dados entram em conflito com informações existentes.";
    }

    if (/[ãõáéíóúç]|não|informe|revise|categoria|usuário|senha|gasto|venda|compra|sessão|conexão/i.test(rawMessage)) {
        return rawMessage;
    }

    if (status === 400) return "Confira os dados informados e tente novamente.";
    if (status === 401) return "Usuário ou senha inválidos.";
    if (status === 403) return "Você não tem permissão para realizar esta ação.";
    if (status === 404) return "Não foi possível encontrar os dados solicitados.";
    if (status === 409) return "Esta operação entrou em conflito com uma alteração existente. Atualize os dados e tente novamente.";
    if (status === 422) return "Os dados informados não atendem às regras da operação. Revise os campos e tente novamente.";
    if (status >= 500) return "O serviço está indisponível no momento. Tente novamente mais tarde.";
    return "Não foi possível concluir a solicitação. Tente novamente.";
}

async function request(path, options = {}) {
    const { headers, authRequired = false, ...rest } = options;
    const response = await fetch(`${API_URL}${path}`, {
        ...rest,
        headers: { "Content-Type": "application/json", ...headers },
    });
    if (response.status === 401 && authRequired) {
        const hadSession = Boolean(getToken());
        clearToken();
        if (hadSession) unauthorizedHandler?.();
    }
    const contentType = response.headers.get("content-type") || "";
    const body = contentType.includes("application/json")
        ? await response.json()
        : null;
    if (!response.ok)
        throw new ApiError(
            response.status,
            body?.message || "Não foi possível concluir a solicitação.",
        );
    return body;
}

function authorized(token, path, options = {}) {
    return request(path, {
        ...options,
        authRequired: true,
        headers: { Authorization: `Bearer ${token}`, ...options.headers },
    });
}

// ----------------------------------------------------------------
// Auth
// ----------------------------------------------------------------
export function login(credentials) {
    return request("/auth/login", {
        method: "POST",
        body: JSON.stringify(credentials),
    });
}
export function register(credentials) {
    return request("/users/register", {
        method: "POST",
        body: JSON.stringify(credentials),
    });
}

// ----------------------------------------------------------------
// User
// ----------------------------------------------------------------
export function getCurrentUser(token) {
    return authorized(token, "/users/me");
}
export function getFinancialSummary(token) {
    return authorized(token, "/users/me/financial-summary");
}
export function deleteUser(token, userId) {
    return authorized(token, `/users/${userId}`, { method: "DELETE" });
}

// ----------------------------------------------------------------
// Categories
// ----------------------------------------------------------------
export function getCategories(token) {
    return authorized(token, "/categories");
}
export function createCategory(token, category) {
    return authorized(token, "/categories", {
        method: "POST",
        body: JSON.stringify(category),
    });
}
export function updateCategory(token, categoryId, category) {
    return authorized(token, `/categories/${categoryId}`, {
        method: "PUT",
        body: JSON.stringify(category),
    });
}
export function deleteCategory(token, categoryId) {
    return authorized(token, `/categories/${categoryId}`, { method: "DELETE" });
}

// ----------------------------------------------------------------
// Items
// ----------------------------------------------------------------
export function getItems(token, categoryId) {
    return authorized(
        token,
        `/items${categoryId ? `?categoryId=${categoryId}` : ""}`,
    );
}
export function getItemById(token, itemId) {
    return authorized(token, `/items/${itemId}`);
}
export function createItem(token, item) {
    return authorized(token, "/items", {
        method: "POST",
        body: JSON.stringify(item),
    });
}
export function updateItem(token, itemId, item) {
    return authorized(token, `/items/${itemId}`, {
        method: "PUT",
        body: JSON.stringify(item),
    });
}
export function sellItem(token, itemId, sellData) {
    return authorized(token, `/items/${itemId}/sell`, {
        method: "PATCH",
        body: JSON.stringify(sellData),
    });
}
export function deleteItem(token, itemId) {
    return authorized(token, `/items/${itemId}`, { method: "DELETE" });
}

// ----------------------------------------------------------------
// Expenses
// ----------------------------------------------------------------
export function getExpensesByItem(token, itemId) {
    return authorized(token, `/expense/item/${itemId}`);
}
export function createExpense(token, expense, idempotencyKey) {
    return authorized(token, "/expense", {
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey },
        body: JSON.stringify(expense),
    });
}
export function updateExpense(token, expenseId, expense) {
    return authorized(token, `/expense/${expenseId}`, {
        method: "PATCH",
        body: JSON.stringify(expense),
    });
}
export function deleteExpense(token, expenseId) {
    return authorized(token, `/expense/${expenseId}`, { method: "DELETE" });
}
