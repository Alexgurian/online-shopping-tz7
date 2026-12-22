const CATALOG_KEY = "os_catalog";
const ORDER_ADMIN_KEY = "os_order_admin";

const INITIAL_CATEGORIES = ["Электроника", "Одежда", "Дом"];
const FULFILLMENT_STATUSES = ["NEW", "PROCESSING", "SHIPPED", "COMPLETED"];

let catalogState = null;
let catalogError = "";

let orderAdmin = [];
let orderAdminError = "";

function makeInitialCatalog() {
    const products = [];

    for (let i = 0; i < items.length; i++) {
        products.push({
            id: items[i].id,
            name: items[i].name,
            category: items[i].category,
            price: items[i].price,
            description: items[i].description,
            isArchived: false
        });
    }

    return {
        products: products,
        categories: INITIAL_CATEGORIES.slice(),
        nextProductId: 10
    };
}

function isValidProduct(product) {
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

function isValidCatalog(state) {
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

function copyCatalog(state) {
    const products = [];

    for (let i = 0; i < state.products.length; i++) {
        const product = state.products[i];
        products.push({
            id: product.id,
            name: product.name,
            category: product.category,
            price: product.price,
            description: typeof product.description === "string" ? product.description : "",
            isArchived: product.isArchived
        });
    }

    return {
        products: products,
        categories: state.categories.slice(),
        nextProductId: state.nextProductId
    };
}

function loadCatalog() {
    catalogState = null;
    catalogError = "";

    let raw;

    try {
        raw = localStorage.getItem(CATALOG_KEY);
    } catch (error) {
        catalogError = "Не удалось прочитать каталог из localStorage.";
        return;
    }

    if (raw === null) {
        const initial = makeInitialCatalog();

        if (!writeStorage(CATALOG_KEY, initial)) {
            catalogError = "Не удалось сохранить начальный каталог в браузере.";
            return;
        }

        catalogState = initial;
        return;
    }

    let data;

    try {
        data = JSON.parse(raw);
    } catch (error) {
        catalogError = "Сохранённый каталог повреждён: JSON не читается. Данные не перезаписаны.";
        return;
    }

    if (!isValidCatalog(data)) {
        catalogError = "Сохранённый каталог повреждён или имеет неверный формат. Данные не перезаписаны.";
        return;
    }

    catalogState = copyCatalog(data);
}

function commitCatalog(nextState) {
    if (!isValidCatalog(nextState)) {
        return "Новое состояние каталога некорректно. Изменения не применены.";
    }

    if (!writeStorage(CATALOG_KEY, nextState)) {
        return "Не удалось сохранить каталог в браузере. Изменения не применены.";
    }

    catalogState = nextState;
    return "";
}

function findProduct(productId) {
    if (catalogState === null) {
        return null;
    }

    for (let i = 0; i < catalogState.products.length; i++) {
        if (catalogState.products[i].id === productId) {
            return catalogState.products[i];
        }
    }

    return null;
}

function findActiveProduct(productId) {
    const product = findProduct(productId);

    if (product === null || product.isArchived) {
        return null;
    }

    return product;
}

function getActiveProducts() {
    const result = [];

    if (catalogState === null) {
        return result;
    }

    for (let i = 0; i < catalogState.products.length; i++) {
        if (!catalogState.products[i].isArchived) {
            result.push(catalogState.products[i]);
        }
    }

    return result;
}

function categoryExists(name) {
    if (catalogState === null) {
        return false;
    }

    return catalogState.categories.indexOf(name) !== -1;
}

function isValidOrderAdminRecord(record, usedIds) {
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

function isValidOrderAdminList(list) {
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

function loadOrderAdmin() {
    orderAdmin = [];
    orderAdminError = "";

    let raw;

    try {
        raw = localStorage.getItem(ORDER_ADMIN_KEY);
    } catch (error) {
        orderAdminError = "Не удалось прочитать стадии заказов из localStorage.";
        return;
    }

    if (raw === null) {
        return;
    }

    let data;

    try {
        data = JSON.parse(raw);
    } catch (error) {
        orderAdminError = "Сохранённые стадии заказов повреждены: JSON не читается. Данные не перезаписаны.";
        return;
    }

    if (!isValidOrderAdminList(data)) {
        orderAdminError = "Сохранённые стадии заказов повреждены. Данные не перезаписаны.";
        return;
    }

    for (let i = 0; i < data.length; i++) {
        orderAdmin.push({
            orderId: data[i].orderId,
            fulfillmentStatus: data[i].fulfillmentStatus
        });
    }
}

function getOrderStage(orderId) {
    for (let i = 0; i < orderAdmin.length; i++) {
        if (orderAdmin[i].orderId === orderId) {
            return orderAdmin[i].fulfillmentStatus;
        }
    }

    return "NEW";
}

function copyOrderAdminList() {
    const copy = [];

    for (let i = 0; i < orderAdmin.length; i++) {
        copy.push({
            orderId: orderAdmin[i].orderId,
            fulfillmentStatus: orderAdmin[i].fulfillmentStatus
        });
    }

    return copy;
}

function commitOrderAdmin(nextList) {
    if (orderAdminError !== "") {
        return "Сохранённые стадии заказов повреждены — изменения недоступны, чтобы не перезаписать данные.";
    }

    if (!isValidOrderAdminList(nextList)) {
        return "Некорректные данные стадий заказов. Изменения не применены.";
    }

    if (!writeStorage(ORDER_ADMIN_KEY, nextList)) {
        return "Не удалось сохранить стадию заказа. Изменения не применены.";
    }

    orderAdmin = nextList;
    return "";
}

function fulfillmentTitle(status) {
    if (status === "NEW") {
        return "Новый";
    }
    if (status === "PROCESSING") {
        return "В обработке";
    }
    if (status === "SHIPPED") {
        return "Отправлен";
    }
    if (status === "COMPLETED") {
        return "Завершён";
    }
    return status;
}
