const PROFILE_KEY = "os_profile";
const CART_KEY = "os_cart";
const ORDERS_KEY = "os_orders";

let storageError = "";
let ordersError = "";

function readStorage(key) {
    try {
        const raw = localStorage.getItem(key);

        if (raw === null) {
            return null;
        }

        return JSON.parse(raw);
    } catch (error) {
        storageError = "Не удалось прочитать сохранённые данные. Начните с пустой корзины.";
        return null;
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        storageError = "Не удалось сохранить данные в браузере. Проверьте настройки хранилища.";
        return false;
    }
}

function loadProfileFromStorage() {
    const data = readStorage(PROFILE_KEY);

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

function saveProfileToStorage(profile) {
    return writeStorage(PROFILE_KEY, {
        name: profile.name,
        email: profile.email
    });
}

function loadCartFromStorage() {
    const data = readStorage(CART_KEY);
    const result = [];

    if (!Array.isArray(data)) {
        return result;
    }

    for (let i = 0; i < data.length; i++) {
        const position = data[i];

        if (position === null || typeof position !== "object") {
            continue;
        }

        const productId = Number(position.productId);
        const quantity = Number(position.quantity);

        if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity < 1) {
            continue;
        }

        if (findProduct(productId) === null) {
            continue;
        }

        result.push({ productId: productId, quantity: quantity });
    }

    return result;
}

function saveCartToStorage() {
    return writeStorage(CART_KEY, cart);
}

function isValidOrder(order) {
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

function loadOrdersFromStorage() {
    const result = [];
    ordersError = "";

    let raw;

    try {
        raw = localStorage.getItem(ORDERS_KEY);
    } catch (error) {
        ordersError = "Не удалось прочитать заказы из localStorage.";
        return result;
    }

    if (raw === null) {
        return result;
    }

    let data;

    try {
        data = JSON.parse(raw);
    } catch (error) {
        ordersError = "Сохранённые заказы повреждены: JSON не читается. Данные не перезаписаны.";
        return result;
    }

    if (!Array.isArray(data)) {
        ordersError = "Сохранённые заказы имеют неверный формат. Данные не перезаписаны.";
        return result;
    }

    const usedIds = {};

    for (let i = 0; i < data.length; i++) {
        const order = data[i];

        if (!isValidOrder(order) || usedIds[order.id] === true) {
            ordersError = "Сохранённые заказы повреждены. Данные не перезаписаны.";
            return [];
        }

        usedIds[order.id] = true;
        result.push(order);
    }

    return result;
}

function saveOrdersToStorage(list) {
    return writeStorage(ORDERS_KEY, list);
}

function showStorageError() {
    const box = document.querySelector("#storage-message");

    if (storageError === "" || box === null) {
        return;
    }

    box.textContent = storageError;
    box.hidden = false;
}
