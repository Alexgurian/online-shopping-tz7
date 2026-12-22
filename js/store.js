import {
    PROFILE_KEY,
    CART_KEY,
    ORDERS_KEY,
    CATALOG_KEY,
    ORDER_ADMIN_KEY,
    BANK_KEY,
    INITIAL_PRODUCTS,
    INITIAL_CATEGORIES,
    INITIAL_NEXT_PRODUCT_ID,
    BANK_CREDIT_LIMIT,
    BANK_START_DEBIT
} from "./constants.js";
import {
    normalizeProfile,
    normalizeCartPosition,
    isValidCatalog,
    isValidOrder,
    isValidOrderAdminList,
    isValidBankState
} from "./validators.js";
import {
    READ_ACCESS_ERROR,
    WRITE_ERROR,
    readKey,
    writeKey
} from "./storage.js";

const state = {
    profile: null,
    isLoggedIn: false,
    isAdmin: false,
    cart: [],
    orders: [],
    ordersError: "",
    catalog: null,
    catalogError: "",
    orderAdmin: [],
    orderAdminError: "",
    bank: null,
    bankError: "",
    storageError: "",
    filters: {
        category: "all",
        sort: "none",
        query: "",
        minPrice: null,
        maxPrice: null
    },
    selectedId: null,
    editingProductId: null,
    activeAdminTab: "products"
};

const FILTER_KEYS = ["category", "sort", "query", "minPrice", "maxPrice"];

function createInitialCatalog() {
    const products = [];

    for (let i = 0; i < INITIAL_PRODUCTS.length; i++) {
        const product = INITIAL_PRODUCTS[i];

        products.push({
            id: product.id,
            name: product.name,
            category: product.category,
            price: product.price,
            description: product.description,
            isArchived: false
        });
    }

    return {
        products: products,
        categories: INITIAL_CATEGORIES.slice(),
        nextProductId: INITIAL_NEXT_PRODUCT_ID
    };
}

function createInitialBank(email) {
    return {
        userEmail: email,
        debitBalance: BANK_START_DEBIT,
        creditLimit: BANK_CREDIT_LIMIT,
        creditDebt: 0,
        transactions: []
    };
}

function catalogHasProduct(productId) {
    if (state.catalog === null) {
        return false;
    }

    for (let i = 0; i < state.catalog.products.length; i++) {
        if (state.catalog.products[i].id === productId) {
            return true;
        }
    }

    return false;
}

export function loadCatalog() {
    state.catalog = null;
    state.catalogError = "";

    const read = readKey(CATALOG_KEY);

    if (read.status === "access") {
        state.catalogError = "Не удалось прочитать каталог из localStorage.";
        return;
    }

    if (read.status === "json") {
        state.catalogError = "Сохранённый каталог повреждён: JSON не читается. Данные не перезаписаны.";
        return;
    }

    if (read.status === "missing") {
        const initial = createInitialCatalog();
        const write = writeKey(CATALOG_KEY, initial);

        if (!write.ok) {
            state.catalogError = "Не удалось сохранить начальный каталог в браузере.";
            return;
        }

        state.catalog = initial;
        return;
    }

    if (!isValidCatalog(read.value)) {
        state.catalogError = "Сохранённый каталог повреждён или имеет неверный формат. Данные не перезаписаны.";
        return;
    }

    state.catalog = read.value;
}

export function loadOrderAdmin() {
    state.orderAdmin = [];
    state.orderAdminError = "";

    const read = readKey(ORDER_ADMIN_KEY);

    if (read.status === "access") {
        state.orderAdminError = "Не удалось прочитать стадии заказов из localStorage.";
        return;
    }

    if (read.status === "json") {
        state.orderAdminError = "Сохранённые стадии заказов повреждены: JSON не читается. Данные не перезаписаны.";
        return;
    }

    if (read.status === "missing") {
        return;
    }

    if (!isValidOrderAdminList(read.value)) {
        state.orderAdminError = "Сохранённые стадии заказов повреждены. Данные не перезаписаны.";
        return;
    }

    const list = [];

    for (let i = 0; i < read.value.length; i++) {
        list.push({
            orderId: read.value[i].orderId,
            fulfillmentStatus: read.value[i].fulfillmentStatus
        });
    }

    state.orderAdmin = list;
}

export function loadCart() {
    state.cart = [];

    const read = readKey(CART_KEY);

    if (read.status === "access" || read.status === "json") {
        state.storageError = READ_ACCESS_ERROR;
        return;
    }

    if (read.status !== "ok" || !Array.isArray(read.value)) {
        return;
    }

    const list = [];

    for (let i = 0; i < read.value.length; i++) {
        const position = normalizeCartPosition(read.value[i]);

        if (position === null) {
            continue;
        }

        if (!catalogHasProduct(position.productId)) {
            continue;
        }

        list.push(position);
    }

    state.cart = list;
}

export function loadProfile() {
    const read = readKey(PROFILE_KEY);

    if (read.status === "access" || read.status === "json") {
        state.profile = null;
        state.storageError = READ_ACCESS_ERROR;
        return;
    }

    state.profile = normalizeProfile(read.value);
}

export function loadOrders() {
    state.orders = [];
    state.ordersError = "";

    const read = readKey(ORDERS_KEY);

    if (read.status === "access") {
        state.ordersError = "Не удалось прочитать заказы из localStorage.";
        return;
    }

    if (read.status === "json") {
        state.ordersError = "Сохранённые заказы повреждены: JSON не читается. Данные не перезаписаны.";
        return;
    }

    if (read.status === "missing") {
        return;
    }

    if (!Array.isArray(read.value)) {
        state.ordersError = "Сохранённые заказы имеют неверный формат. Данные не перезаписаны.";
        return;
    }

    const usedIds = {};

    for (let i = 0; i < read.value.length; i++) {
        const order = read.value[i];

        if (!isValidOrder(order) || usedIds[order.id] === true) {
            state.ordersError = "Сохранённые заказы повреждены. Данные не перезаписаны.";
            return;
        }

        usedIds[order.id] = true;
    }

    state.orders = read.value;
}

export function loadBank() {
    state.bankError = "";

    if (state.profile === null) {
        state.bank = null;
        return;
    }

    if (state.bank !== null && state.bank.userEmail === state.profile.email) {
        return;
    }

    const email = state.profile.email;
    const read = readKey(BANK_KEY);

    if (read.status === "access") {
        state.bank = null;
        state.bankError = "Не удалось прочитать счета из localStorage.";
        return;
    }

    if (read.status === "json") {
        state.bank = null;
        state.bankError = "Сохранённые счета повреждены: JSON не читается.";
        return;
    }

    if (read.status === "missing") {
        const initial = createInitialBank(email);
        const write = writeKey(BANK_KEY, initial);

        if (!write.ok) {
            state.bank = null;
            state.bankError = "Не удалось сохранить начальные счета в браузере.";
            state.storageError = WRITE_ERROR;
            return;
        }

        state.bank = initial;
        return;
    }

    if (!isValidBankState(read.value, email)) {
        state.bank = null;
        state.bankError = "Сохранённые счета повреждены. Начальные значения не подставляю, чтобы не потерять данные.";
        return;
    }

    state.bank = read.value;
}

export function commitProfile(nextProfile) {
    const next = {
        name: nextProfile.name,
        email: nextProfile.email
    };
    const write = writeKey(PROFILE_KEY, next);

    if (!write.ok) {
        state.storageError = WRITE_ERROR;
        return WRITE_ERROR;
    }

    state.profile = next;
    return "";
}

export function commitCart(nextCart) {
    const write = writeKey(CART_KEY, nextCart);

    if (!write.ok) {
        state.storageError = WRITE_ERROR;
        return WRITE_ERROR;
    }

    state.cart = nextCart;
    return "";
}

export function commitOrders(nextOrders) {
    const write = writeKey(ORDERS_KEY, nextOrders);

    if (!write.ok) {
        state.storageError = WRITE_ERROR;
        return WRITE_ERROR;
    }

    state.orders = nextOrders;
    return "";
}

export function commitCatalog(nextCatalog) {
    if (!isValidCatalog(nextCatalog)) {
        return "Новое состояние каталога некорректно. Изменения не применены.";
    }

    const write = writeKey(CATALOG_KEY, nextCatalog);

    if (!write.ok) {
        state.storageError = WRITE_ERROR;
        return "Не удалось сохранить каталог в браузере. Изменения не применены.";
    }

    state.catalog = nextCatalog;
    return "";
}

export function commitOrderAdmin(nextList) {
    if (state.orderAdminError !== "") {
        return "Сохранённые стадии заказов повреждены — изменения недоступны, чтобы не перезаписать данные.";
    }

    if (!isValidOrderAdminList(nextList)) {
        return "Некорректные данные стадий заказов. Изменения не применены.";
    }

    const write = writeKey(ORDER_ADMIN_KEY, nextList);

    if (!write.ok) {
        return "Не удалось сохранить стадию заказа. Изменения не применены.";
    }

    state.orderAdmin = nextList;
    return "";
}

export function commitBank(nextBank) {
    if (state.profile === null || !isValidBankState(nextBank, state.profile.email)) {
        return "Операция нарушила бы целостность счетов.";
    }

    const write = writeKey(BANK_KEY, nextBank);

    if (!write.ok) {
        state.storageError = WRITE_ERROR;
        return "Не удалось сохранить операцию. Счета не изменены.";
    }

    state.bank = nextBank;
    return "";
}

export function getProfile() {
    return state.profile;
}

export function getIsLoggedIn() {
    return state.isLoggedIn;
}

export function getIsAdmin() {
    return state.isAdmin;
}

export function canUseAdmin() {
    return state.isLoggedIn === true && state.profile !== null && state.isAdmin === true;
}

export function getCart() {
    return state.cart;
}

export function getOrders() {
    return state.orders;
}

export function getOrdersError() {
    return state.ordersError;
}

export function getCatalog() {
    return state.catalog;
}

export function getCatalogError() {
    return state.catalogError;
}

export function getOrderAdmin() {
    return state.orderAdmin;
}

export function getOrderAdminError() {
    return state.orderAdminError;
}

export function getBank() {
    return state.bank;
}

export function getBankError() {
    return state.bankError;
}

export function getStorageError() {
    return state.storageError;
}

export function getCatalogFilters() {
    return state.filters;
}

export function getSelectedId() {
    return state.selectedId;
}

export function getEditingProductId() {
    return state.editingProductId;
}

export function getActiveAdminTab() {
    return state.activeAdminTab;
}

export function setLoggedIn(flag) {
    state.isLoggedIn = flag === true;
    state.isAdmin = false;
    state.editingProductId = null;
}

export function setAdmin(flag) {
    state.isAdmin = flag === true;
}

export function setCatalogFilters(patch) {
    if (patch === null || typeof patch !== "object") {
        return;
    }

    for (let i = 0; i < FILTER_KEYS.length; i++) {
        const key = FILTER_KEYS[i];

        if (Object.prototype.hasOwnProperty.call(patch, key)) {
            state.filters[key] = patch[key];
        }
    }
}

export function setSelectedId(id) {
    state.selectedId = id;
}

export function setEditingProductId(id) {
    state.editingProductId = id;
}

export function setActiveAdminTab(name) {
    state.activeAdminTab = name;
}

export function setStorageError(text) {
    state.storageError = text;
}
