import {
    PAYMENT_METHODS,
    FULFILLMENT_STATUSES,
    BANK_TYPES,
    BANK_CREDIT_LIMIT
} from "./constants.js";

export function isValidNameText(text, minLength) {
    return typeof text === "string" && text.trim().length >= minLength;
}

export function normalizeProfile(data) {
    if (data === null || typeof data !== "object") {
        return null;
    }

    const name = typeof data.name === "string" ? data.name.trim() : "";
    const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";

    if (name === "" || email === "") {
        return null;
    }

    return { name: name, email: email };
}

export function isValidEntityId(v) {
    return Number.isSafeInteger(v) && v >= 1;
}

export function parseIntegerText(text) {
    const value = text.trim();

    if (value === "") {
        return null;
    }

    const parsed = Number(value);

    if (!Number.isInteger(parsed)) {
        return null;
    }

    return parsed;
}

export function parsePositiveIdText(text) {
    const value = text.trim();

    if (!/^\d+$/.test(value)) {
        return null;
    }

    const parsed = Number(value);

    if (!Number.isSafeInteger(parsed) || parsed < 1) {
        return null;
    }

    return parsed;
}

export function isDigitsOnly(text) {
    return /^\d+$/.test(text);
}

export function parsePositiveInteger(text) {
    const raw = String(text).trim();

    if (raw === "") {
        return null;
    }

    if (!isDigitsOnly(raw)) {
        return null;
    }

    const value = Number(raw);

    if (!Number.isSafeInteger(value) || value <= 0) {
        return null;
    }

    return value;
}

export function parseOptionalPrice(text) {
    const value = text.trim();

    if (value === "") {
        return null;
    }

    if (!isDigitsOnly(value)) {
        return NaN;
    }

    return Number(value);
}

export function isValidPriceValue(v) {
    if (v === null) {
        return true;
    }

    return Number.isFinite(v) && v >= 0;
}

export function isValidQuantity(v) {
    return Number.isInteger(v) && v >= 1;
}

export function isValidPaymentMethod(v) {
    return PAYMENT_METHODS.indexOf(v) !== -1;
}

export function normalizeCartPosition(position) {
    if (position === null || typeof position !== "object") {
        return null;
    }

    const productId = Number(position.productId);
    const quantity = Number(position.quantity);

    if (!Number.isInteger(productId) || !isValidQuantity(quantity)) {
        return null;
    }

    return { productId: productId, quantity: quantity };
}

export function isValidProduct(product) {
    if (product === null || typeof product !== "object" || Array.isArray(product)) {
        return false;
    }

    if (!Number.isSafeInteger(product.id) || product.id < 1) {
        return false;
    }

    if (typeof product.name !== "string" || product.name.trim().length < 2 || product.name !== product.name.trim()) {
        return false;
    }

    if (typeof product.category !== "string" || product.category.trim() === "") {
        return false;
    }

    if (!Number.isSafeInteger(product.price) || product.price <= 0) {
        return false;
    }

    if (typeof product.isArchived !== "boolean") {
        return false;
    }

    if (product.description !== undefined && typeof product.description !== "string") {
        return false;
    }

    return true;
}

export function isValidCatalog(state) {
    if (state === null || typeof state !== "object" || Array.isArray(state)) {
        return false;
    }

    if (!Array.isArray(state.products) || !Array.isArray(state.categories)) {
        return false;
    }

    if (!Number.isSafeInteger(state.nextProductId) || state.nextProductId < 1) {
        return false;
    }

    const categoryKeys = {};

    for (let i = 0; i < state.categories.length; i++) {
        const category = state.categories[i];

        if (typeof category !== "string" || category !== category.trim() || category.length < 2) {
            return false;
        }

        const key = category.toLowerCase();

        if (categoryKeys[key] === true) {
            return false;
        }

        categoryKeys[key] = true;
    }

    const productIds = {};
    let maxId = 0;

    for (let i = 0; i < state.products.length; i++) {
        const product = state.products[i];

        if (!isValidProduct(product)) {
            return false;
        }

        if (productIds[product.id] === true) {
            return false;
        }

        productIds[product.id] = true;

        if (product.category !== "" && state.categories.indexOf(product.category) === -1) {
            return false;
        }

        if (product.id > maxId) {
            maxId = product.id;
        }
    }

    if (state.nextProductId <= maxId) {
        return false;
    }

    return true;
}

export function isValidOrder(order) {
    if (order === null || typeof order !== "object" || Array.isArray(order)) {
        return false;
    }

    if (!Number.isSafeInteger(order.id) || order.id < 1) {
        return false;
    }

    if (typeof order.userEmail !== "string" || !Array.isArray(order.items)) {
        return false;
    }

    if (typeof order.createdAt !== "string" || !Number.isSafeInteger(order.total) || order.total < 0 ||
        typeof order.paymentMethod !== "string" || typeof order.status !== "string") {
        return false;
    }

    for (let j = 0; j < order.items.length; j++) {
        const item = order.items[j];

        if (item === null || typeof item !== "object" ||
            !Number.isSafeInteger(item.productId) || item.productId < 1 ||
            typeof item.name !== "string" ||
            !Number.isSafeInteger(item.price) || item.price < 0 ||
            !Number.isInteger(item.quantity) || item.quantity < 1) {
            return false;
        }
    }

    return true;
}

export function isValidTransaction(transaction) {
    if (transaction === null || typeof transaction !== "object") {
        return false;
    }

    if (!Number.isSafeInteger(transaction.id) || transaction.id < 1) {
        return false;
    }

    if (typeof transaction.createdAt !== "string" || transaction.createdAt.trim() === "") {
        return false;
    }

    if (BANK_TYPES.indexOf(transaction.type) === -1) {
        return false;
    }

    if (!Number.isSafeInteger(transaction.amount) || transaction.amount < 1) {
        return false;
    }

    if (!Number.isSafeInteger(transaction.interest) || transaction.interest < 0) {
        return false;
    }

    if (!Number.isSafeInteger(transaction.debitAfter) || transaction.debitAfter < 0) {
        return false;
    }

    if (!Number.isSafeInteger(transaction.debtAfter) || transaction.debtAfter < 0) {
        return false;
    }

    if (transaction.type === "PAYMENT_DEBIT" || transaction.type === "PAYMENT_CREDIT") {
        if (!Number.isSafeInteger(transaction.orderId) || transaction.orderId < 1) {
            return false;
        }
    } else if (transaction.orderId !== null) {
        return false;
    }

    return true;
}

export function isValidBankState(state, email) {
    if (state === null || typeof state !== "object") {
        return false;
    }

    if (typeof state.userEmail !== "string" || state.userEmail.toLowerCase() !== email) {
        return false;
    }

    if (!Number.isSafeInteger(state.debitBalance) || state.debitBalance < 0) {
        return false;
    }

    if (state.creditLimit !== BANK_CREDIT_LIMIT) {
        return false;
    }

    if (!Number.isSafeInteger(state.creditDebt) || state.creditDebt < 0 || state.creditDebt > state.creditLimit) {
        return false;
    }

    if (!Array.isArray(state.transactions)) {
        return false;
    }

    const paidOrders = {};

    for (let i = 0; i < state.transactions.length; i++) {
        const transaction = state.transactions[i];

        if (!isValidTransaction(transaction)) {
            return false;
        }

        if (transaction.type === "PAYMENT_DEBIT" || transaction.type === "PAYMENT_CREDIT") {
            if (paidOrders[transaction.orderId] === true) {
                return false;
            }
            paidOrders[transaction.orderId] = true;
        }
    }

    if (state.transactions.length > 0) {
        const last = state.transactions[state.transactions.length - 1];

        if (last.debitAfter !== state.debitBalance || last.debtAfter !== state.creditDebt) {
            return false;
        }
    }

    return true;
}

export function isValidOrderAdminRecord(record, usedIds) {
    if (record === null || typeof record !== "object" || Array.isArray(record)) {
        return false;
    }

    if (!Number.isSafeInteger(record.orderId) || record.orderId < 1) {
        return false;
    }

    if (FULFILLMENT_STATUSES.indexOf(record.fulfillmentStatus) === -1) {
        return false;
    }

    if (usedIds[record.orderId] === true) {
        return false;
    }

    return true;
}

export function isValidOrderAdminList(list) {
    if (!Array.isArray(list)) {
        return false;
    }

    const usedIds = {};

    for (let i = 0; i < list.length; i++) {
        if (!isValidOrderAdminRecord(list[i], usedIds)) {
            return false;
        }

        usedIds[list[i].orderId] = true;
    }

    return true;
}
