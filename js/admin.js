import { FULFILLMENT_STATUSES, MIN_NAME_LENGTH } from "./constants.js";
import {
    isValidNameText,
    isDigitsOnly,
    parsePositiveInteger
} from "./validators.js";
import {
    canUseAdmin as storeCanUseAdmin,
    getIsLoggedIn,
    getProfile,
    getCatalog,
    getCatalogError,
    getOrders,
    getOrdersError,
    getOrderAdmin,
    getOrderAdminError,
    getBank,
    getBankError,
    getActiveAdminTab,
    getEditingProductId,
    getCatalogFilters,
    setAdmin,
    setActiveAdminTab,
    setEditingProductId,
    setCatalogFilters,
    commitCatalog,
    commitOrderAdmin
} from "./store.js";
import {
    findProduct,
    copyCatalog,
    categoryExists,
    countProductsInCategory,
    cartHasProduct,
    orderNumbersWithProduct
} from "./catalog.js";
import { findOrderById } from "./orders.js";
import { isOrderPaid, getOrderStatus } from "./bank.js";
import { priceText } from "./format.js";

export function canUseAdmin() {
    return storeCanUseAdmin();
}

export function enterAdminMode() {
    if (!getIsLoggedIn() || getProfile() === null) {
        setAdmin(false);
        return {
            ok: false,
            message: "Режим администратора доступен только после учебного входа."
        };
    }

    setAdmin(true);
    setActiveAdminTab("products");
    return { ok: true, message: "" };
}

export function resetAdminMode() {
    setAdmin(false);
    setEditingProductId(null);
}

export function getOrderStage(orderId) {
    const list = getOrderAdmin();

    for (let i = 0; i < list.length; i++) {
        if (list[i].orderId === orderId) {
            return list[i].fulfillmentStatus;
        }
    }

    return "NEW";
}

export function copyOrderAdminList() {
    const list = getOrderAdmin();
    const copy = [];

    for (let i = 0; i < list.length; i++) {
        copy.push({
            orderId: list[i].orderId,
            fulfillmentStatus: list[i].fulfillmentStatus
        });
    }

    return copy;
}

export function changeOrderStage(orderId, nextStatus) {
    if (!canUseAdmin()) {
        return { ok: false, message: "Режим администратора недоступен." };
    }

    const ordersError = getOrdersError();

    if (ordersError !== "") {
        return { ok: false, message: ordersError };
    }

    const bankError = getBankError();

    if (bankError !== "" || getBank() === null) {
        return {
            ok: false,
            message: "Оплата недоступна: " + (bankError !== "" ? bankError : "данные банка не загружены.")
        };
    }

    const orderAdminError = getOrderAdminError();

    if (orderAdminError !== "") {
        return { ok: false, message: orderAdminError + " Изменение стадии недоступно." };
    }

    const order = findOrderById(orderId);

    if (order === null) {
        return { ok: false, message: "Заказ №" + orderId + " не найден." };
    }

    if (FULFILLMENT_STATUSES.indexOf(nextStatus) === -1) {
        return { ok: false, message: "Неизвестная стадия: " + nextStatus + "." };
    }

    const current = getOrderStage(orderId);

    if (current === nextStatus) {
        return { ok: false, message: "Заказ №" + orderId + " уже в стадии " + current + "." };
    }

    let allowedNext = "";

    if (current === "NEW") {
        allowedNext = "PROCESSING";
    } else if (current === "PROCESSING") {
        allowedNext = "SHIPPED";
    } else if (current === "SHIPPED") {
        allowedNext = "COMPLETED";
    }

    if (allowedNext === "") {
        return {
            ok: false,
            message: "Заказ №" + orderId + " уже завершён (COMPLETED). Обратные переходы запрещены."
        };
    }

    if (nextStatus !== allowedNext) {
        return {
            ok: false,
            message: "Переход " + current + " → " + nextStatus + " запрещён. Для заказа №" + orderId +
                " допустим только " + current + " → " + allowedNext + "; обратные переходы запрещены."
        };
    }

    if (current === "NEW" && nextStatus === "PROCESSING" && !isOrderPaid(orderId)) {
        return {
            ok: false,
            message: "Заказ №" + orderId +
                " не оплачен (DEMO_CREATED). Переход NEW → PROCESSING разрешён только после оплаты в банке."
        };
    }

    const nextList = copyOrderAdminList();
    let found = false;

    for (let i = 0; i < nextList.length; i++) {
        if (nextList[i].orderId === orderId) {
            nextList[i].fulfillmentStatus = nextStatus;
            found = true;
            break;
        }
    }

    if (!found) {
        nextList.push({ orderId: orderId, fulfillmentStatus: nextStatus });
    }

    const saveError = commitOrderAdmin(nextList);

    if (saveError !== "") {
        return { ok: false, message: saveError };
    }

    return {
        ok: true,
        message: "Заказ №" + orderId + ": стадия " + current + " → " + nextStatus +
            ". Оплата, банк и суммы заказа не изменены."
    };
}

function catalogUnavailable() {
    return getCatalog() === null || getCatalogError() !== "";
}

function catalogUnavailableMessage(fallback) {
    const catalogError = getCatalogError();
    return catalogError !== "" ? catalogError : fallback;
}

export function buildCategorySelectView(currentValue) {
    const keepValue = currentValue === undefined || currentValue === null ? "" : String(currentValue);

    if (catalogUnavailable()) {
        return { options: [], placeholder: "Категории недоступны", value: "" };
    }

    const catalog = getCatalog();
    const categories = catalog.categories;

    if (categories.length === 0) {
        return {
            options: [],
            placeholder: "Нет категорий — добавьте в разделе «Категории»",
            value: ""
        };
    }

    let desired = "";
    const editingProductId = getEditingProductId();

    if (editingProductId !== null) {
        const editing = findProduct(editingProductId);

        if (editing !== null && categories.indexOf(editing.category) !== -1) {
            desired = editing.category;
        }
    }

    if (desired === "" && keepValue !== "" && categories.indexOf(keepValue) !== -1) {
        desired = keepValue;
    }

    if (desired === "") {
        desired = categories[0];
    }

    return { options: categories.slice(), placeholder: "", value: desired };
}

export function buildProductFormView() {
    const available = !catalogUnavailable();
    const editingProductId = getEditingProductId();
    const product = editingProductId !== null ? findProduct(editingProductId) : null;
    const selectView = buildCategorySelectView(product !== null ? product.category : "");

    if (editingProductId !== null) {
        return {
            title: "Изменение товара ID " + editingProductId,
            editingNote: "ID " + editingProductId + " сохраняется при редактировании, вручную ID не меняется.",
            categories: selectView.options,
            category: product !== null ? product.category : selectView.value,
            name: product !== null ? product.name : "",
            price: product !== null ? String(product.price) : ""
        };
    }

    return {
        title: "Новый товар",
        editingNote: available
            ? "ID назначится автоматически: " + getCatalog().nextProductId
            : "ID назначится автоматически",
        categories: selectView.options,
        category: selectView.value,
        name: "",
        price: ""
    };
}

export function selectProductForEdit(productId) {
    if (!canUseAdmin()) {
        return { ok: false, message: "Режим администратора недоступен.", form: null };
    }

    if (catalogUnavailable()) {
        return { ok: false, message: catalogUnavailableMessage("Каталог не загружен."), form: null };
    }

    const product = findProduct(productId);

    if (product === null) {
        return {
            ok: false,
            message: "Товар с ID " + productId + " не найден. Данные каталога не изменены.",
            form: null
        };
    }

    setEditingProductId(productId);

    return {
        ok: true,
        message: "Выбран товар ID " + productId + ". Измените поля и нажмите «Сохранить товар».",
        form: buildProductFormView()
    };
}

export function readProductForm(input) {
    const name = String(input.nameRaw).trim();

    if (!isValidNameText(name, MIN_NAME_LENGTH)) {
        return { error: "Название после удаления пробелов должно содержать минимум 2 символа." };
    }

    const category = input.category;

    if (!categoryExists(category)) {
        return { error: "Выберите существующую категорию из списка." };
    }

    const priceRaw = String(input.priceRaw).trim();

    if (priceRaw === "") {
        return { error: "Укажите цену целым положительным числом рублей." };
    }

    if (!isDigitsOnly(priceRaw)) {
        return { error: "Цена должна быть целым положительным числом рублей: без дробей, минуса и букв." };
    }

    const price = parsePositiveInteger(priceRaw);

    if (price === null) {
        return {
            error: "Цена должна быть положительным безопасным целым числом рублей (0 и отрицательные не подходят)."
        };
    }

    return { name: name, category: category, price: price };
}

export function submitProductForm(input) {
    if (!canUseAdmin()) {
        return { ok: false, message: "Режим администратора недоступен.", changed: false, resetForm: false };
    }

    if (catalogUnavailable()) {
        return {
            ok: false,
            message: catalogUnavailableMessage("Каталог не загружен. Изменения невозможны."),
            changed: false,
            resetForm: false
        };
    }

    const formInput = readProductForm(input);

    if (formInput.error !== undefined) {
        return { ok: false, message: formInput.error, changed: false, resetForm: false };
    }

    const nextState = copyCatalog(getCatalog());
    const editingProductId = getEditingProductId();

    if (editingProductId === null) {
        const newId = nextState.nextProductId;

        if (!Number.isSafeInteger(newId + 1)) {
            return {
                ok: false,
                message: "Следующий ID вне безопасного диапазона чисел.",
                changed: false,
                resetForm: false
            };
        }

        nextState.products.push({
            id: newId,
            name: formInput.name,
            category: formInput.category,
            price: formInput.price,
            description: "",
            isArchived: false
        });
        nextState.nextProductId = newId + 1;

        const saveError = commitCatalog(nextState);

        if (saveError !== "") {
            return { ok: false, message: saveError, changed: false, resetForm: false };
        }

        setEditingProductId(null);

        return {
            ok: true,
            message: "Товар «" + formInput.name + "» добавлен с ID " + newId +
                ". Цена: " + priceText(formInput.price) + ".",
            changed: true,
            resetForm: true
        };
    }

    let index = -1;

    for (let i = 0; i < nextState.products.length; i++) {
        if (nextState.products[i].id === editingProductId) {
            index = i;
            break;
        }
    }

    if (index === -1) {
        return {
            ok: false,
            message: "Товар с ID " + editingProductId + " не найден. Данные каталога не изменены.",
            changed: false,
            resetForm: false
        };
    }

    const oldPrice = nextState.products[index].price;
    nextState.products[index].name = formInput.name;
    nextState.products[index].category = formInput.category;
    nextState.products[index].price = formInput.price;

    const saveError = commitCatalog(nextState);

    if (saveError !== "") {
        return { ok: false, message: saveError, changed: false, resetForm: false };
    }

    const savedId = editingProductId;
    setEditingProductId(null);

    let message = "Товар ID " + savedId + " сохранён.";

    if (oldPrice !== formInput.price) {
        message += " Цена изменена: " + priceText(oldPrice) + " → " + priceText(formInput.price) +
            ". Цена в корзине пересчитана по каталогу; старые заказы не изменены.";
    } else {
        message += " Старые заказы не изменены.";
    }

    return { ok: true, message: message, changed: true, resetForm: true };
}

export function toggleProductArchive(productId) {
    if (!canUseAdmin()) {
        return { ok: false, message: "Режим администратора недоступен.", changed: false };
    }

    if (catalogUnavailable()) {
        return { ok: false, message: catalogUnavailableMessage("Каталог не загружен."), changed: false };
    }

    const nextState = copyCatalog(getCatalog());
    let product = null;

    for (let i = 0; i < nextState.products.length; i++) {
        if (nextState.products[i].id === productId) {
            product = nextState.products[i];
            break;
        }
    }

    if (product === null) {
        return { ok: false, message: "Товар с ID " + productId + " не найден.", changed: false };
    }

    product.isArchived = !product.isArchived;

    const saveError = commitCatalog(nextState);

    if (saveError !== "") {
        return { ok: false, message: saveError, changed: false };
    }

    const inCart = cartHasProduct(productId);
    let message = "";

    if (product.isArchived) {
        message = "Товар ID " + productId + " архивирован и скрыт из каталога покупателя.";

        if (inCart) {
            message += " Он остался в корзине и помечен как недоступный: удалите позицию или восстановите товар.";
        }

        message += " Старые заказы не изменены.";
    } else {
        message = "Товар ID " + productId + " восстановлен и снова доступен для покупки.";

        if (inCart) {
            message += " Позиция в корзине снова доступна.";
        }
    }

    return { ok: true, message: message, changed: true };
}

export function deleteProduct(productId, askConfirm) {
    if (!canUseAdmin()) {
        return { ok: false, message: "Режим администратора недоступен.", changed: false };
    }

    if (catalogUnavailable()) {
        return { ok: false, message: catalogUnavailableMessage("Каталог не загружен."), changed: false };
    }

    const product = findProduct(productId);

    if (product === null) {
        return { ok: false, message: "Товар с ID " + productId + " не найден.", changed: false };
    }

    const orderResult = orderNumbersWithProduct(productId);

    if (orderResult.error !== "") {
        return {
            ok: false,
            message: "Нельзя проверить заказы: " + orderResult.error + " Удаление недоступно, данные не изменены.",
            changed: false
        };
    }

    const inCart = cartHasProduct(productId);
    const orderNumbers = orderResult.numbers;

    if (inCart || orderNumbers.length > 0) {
        const places = [];

        if (inCart) {
            places.push("в корзине");
        }

        if (orderNumbers.length > 0) {
            places.push("в заказах №" + orderNumbers.join(", "));
        }

        return {
            ok: false,
            message: "Товар ID " + productId + " удалить окончательно нельзя: он встречается " +
                places.join(" и ") +
                " (учитываются все заказы, включая неоплаченные и архивные позиции). Можно архивировать товар.",
            changed: false
        };
    }

    const confirmed = askConfirm(
        "Удалить товар «" + product.name + "» (ID " + productId + ") окончательно? Это действие нельзя отменить.");

    if (!confirmed) {
        return {
            ok: true,
            message: "Удаление товара ID " + productId + " отменено. Данные не изменены.",
            changed: false
        };
    }

    const nextState = copyCatalog(getCatalog());

    for (let i = 0; i < nextState.products.length; i++) {
        if (nextState.products[i].id === productId) {
            nextState.products.splice(i, 1);
            break;
        }
    }

    const savedNextId = nextState.nextProductId;
    const saveError = commitCatalog(nextState);

    if (saveError !== "") {
        return { ok: false, message: saveError, changed: false };
    }

    if (getEditingProductId() === productId) {
        setEditingProductId(null);
    }

    return {
        ok: true,
        message: "Товар ID " + productId + " удалён окончательно. Следующий свободный ID: " +
            savedNextId + " (не уменьшается).",
        changed: true
    };
}

function findCategoryDuplicate(categories, name, skipIndex) {
    const key = name.trim().toLowerCase();

    for (let i = 0; i < categories.length; i++) {
        if (i === skipIndex) {
            continue;
        }

        if (categories[i].trim().toLowerCase() === key) {
            return i;
        }
    }

    return -1;
}

export function addCategory(nameRaw) {
    if (!canUseAdmin()) {
        return { ok: false, message: "Режим администратора недоступен.", changed: false };
    }

    if (catalogUnavailable()) {
        return {
            ok: false,
            message: catalogUnavailableMessage("Каталог не загружен. Изменения невозможны."),
            changed: false
        };
    }

    const catalog = getCatalog();
    const name = String(nameRaw).trim();

    if (!isValidNameText(name, MIN_NAME_LENGTH)) {
        return {
            ok: false,
            message: "Название категории после удаления пробелов должно содержать минимум 2 символа.",
            changed: false
        };
    }

    if (findCategoryDuplicate(catalog.categories, name, -1) !== -1) {
        return {
            ok: false,
            message: "Категория «" + name + "» уже существует. Дубли без учёта регистра и пробелов запрещены.",
            changed: false
        };
    }

    const nextState = copyCatalog(catalog);
    nextState.categories.push(name);

    const saveError = commitCatalog(nextState);

    if (saveError !== "") {
        return { ok: false, message: saveError, changed: false };
    }

    return {
        ok: true,
        message: "Категория «" + name + "» добавлена. Она доступна в форме товара и в фильтрах покупателя.",
        changed: true
    };
}

export function renameCategory(oldName, newNameRaw) {
    if (!canUseAdmin()) {
        return { ok: false, message: "Режим администратора недоступен.", changed: false };
    }

    if (catalogUnavailable()) {
        return { ok: false, message: catalogUnavailableMessage("Каталог не загружен."), changed: false };
    }

    const catalog = getCatalog();
    const index = catalog.categories.indexOf(oldName);

    if (index === -1) {
        return {
            ok: false,
            message: "Категория «" + oldName + "» не найдена. Данные не изменены.",
            changed: false
        };
    }

    const newName = String(newNameRaw).trim();

    if (!isValidNameText(newName, MIN_NAME_LENGTH)) {
        return {
            ok: false,
            message: "Название категории после удаления пробелов должно содержать минимум 2 символа.",
            changed: false
        };
    }

    if (newName === oldName) {
        return {
            ok: true,
            message: "Название категории не изменилось. Данные не изменены.",
            changed: false
        };
    }

    if (findCategoryDuplicate(catalog.categories, newName, index) !== -1) {
        return {
            ok: false,
            message: "Категория «" + newName + "» уже существует. Дубли без учёта регистра запрещены.",
            changed: false
        };
    }

    const nextState = copyCatalog(catalog);
    nextState.categories[index] = newName;
    let changedProducts = 0;

    for (let i = 0; i < nextState.products.length; i++) {
        if (nextState.products[i].category === oldName) {
            nextState.products[i].category = newName;
            changedProducts++;
        }
    }

    const saveError = commitCatalog(nextState);

    if (saveError !== "") {
        return { ok: false, message: saveError, changed: false };
    }

    if (getCatalogFilters().category === oldName) {
        setCatalogFilters({ category: newName });
    }

    return {
        ok: true,
        message: "Категория «" + oldName + "» переименована в «" + newName + "». Обновлено товаров: " +
            changedProducts + " (включая архивные). Старые заказы не изменены.",
        changed: true
    };
}

export function deleteCategory(categoryName) {
    if (!canUseAdmin()) {
        return { ok: false, message: "Режим администратора недоступен.", changed: false };
    }

    if (catalogUnavailable()) {
        return { ok: false, message: catalogUnavailableMessage("Каталог не загружен."), changed: false };
    }

    const catalog = getCatalog();
    const index = catalog.categories.indexOf(categoryName);

    if (index === -1) {
        return {
            ok: false,
            message: "Категория «" + categoryName + "» не найдена. Данные не изменены.",
            changed: false
        };
    }

    const productCount = countProductsInCategory(categoryName);

    if (productCount > 0) {
        return {
            ok: false,
            message: "Нельзя удалить категорию «" + categoryName + "»: в ней есть товары (" + productCount +
                ", включая архивные). Сначала перенесите или удалите товары.",
            changed: false
        };
    }

    const nextState = copyCatalog(catalog);
    nextState.categories.splice(index, 1);

    const saveError = commitCatalog(nextState);

    if (saveError !== "") {
        return { ok: false, message: saveError, changed: false };
    }

    if (getCatalogFilters().category === categoryName) {
        setCatalogFilters({ category: "all" });
    }

    return {
        ok: true,
        message: "Категория «" + categoryName + "» удалена. Фильтры покупателя и форма товара обновлены.",
        changed: true
    };
}

export function buildAdminView() {
    const allowed = canUseAdmin();
    let lockMessage = "";

    if (!allowed) {
        if (!getIsLoggedIn() || getProfile() === null) {
            lockMessage = "Режим администратора доступен только после учебного входа. Гостю административные действия запрещены.";
        } else {
            lockMessage = "Режим администратора выключен. Откройте «Личный кабинет» и нажмите «Режим администратора».";
        }
    }

    return { allowed: allowed, lockMessage: lockMessage, tab: getActiveAdminTab() };
}

export function buildAdminProductsView() {
    if (catalogUnavailable()) {
        return {
            available: false,
            error: catalogUnavailableMessage("Каталог не загружен: сохранённые данные недоступны."),
            summary: "",
            rows: []
        };
    }

    const catalog = getCatalog();
    const rows = [];
    let activeCount = 0;
    let archivedCount = 0;

    for (let i = 0; i < catalog.products.length; i++) {
        const product = catalog.products[i];

        if (product.isArchived) {
            archivedCount++;
        } else {
            activeCount++;
        }

        rows.push({
            id: product.id,
            name: product.name,
            category: product.category,
            price: product.price,
            isArchived: product.isArchived
        });
    }

    return {
        available: true,
        error: "",
        summary: "Всего товаров: " + catalog.products.length +
            " • активных: " + activeCount + " • архивных: " + archivedCount +
            " • следующий ID: " + catalog.nextProductId,
        rows: rows
    };
}

export function buildAdminCategoriesView() {
    if (catalogUnavailable()) {
        return {
            available: false,
            error: catalogUnavailableMessage("Каталог не загружен: категории недоступны."),
            categories: []
        };
    }

    const catalog = getCatalog();
    const categories = [];

    for (let i = 0; i < catalog.categories.length; i++) {
        const name = catalog.categories[i];
        categories.push({ name: name, count: countProductsInCategory(name) });
    }

    return { available: true, error: "", categories: categories };
}

function nextStageInfo(stage, paid) {
    if (stage === "NEW") {
        if (paid) {
            return { nextStatus: "PROCESSING", nextTitle: "В обработку (PROCESSING)", note: "" };
        }
        return {
            nextStatus: "",
            nextTitle: "",
            note: "Не оплачен: переход NEW → PROCESSING доступен только после оплаты."
        };
    }

    if (stage === "PROCESSING") {
        return { nextStatus: "SHIPPED", nextTitle: "Отправить (SHIPPED)", note: "" };
    }

    if (stage === "SHIPPED") {
        return { nextStatus: "COMPLETED", nextTitle: "Завершить (COMPLETED)", note: "" };
    }

    if (stage === "COMPLETED") {
        return {
            nextStatus: "",
            nextTitle: "",
            note: "Заказ завершён. Обратные переходы запрещены."
        };
    }

    return { nextStatus: "", nextTitle: "", note: "" };
}

export function buildAdminOrdersView(filters) {
    const paymentFilter = filters && filters.paymentFilter !== undefined ? filters.paymentFilter : "all";
    const stageFilter = filters && filters.stageFilter !== undefined ? filters.stageFilter : "all";
    const ordersError = getOrdersError();
    const bankError = getBankError();
    const bankUnavailable = bankError !== "" || getBank() === null;
    const orderAdminError = getOrderAdminError();
    let errorText = "";

    if (ordersError !== "") {
        errorText += ordersError;
    }

    if (bankUnavailable) {
        if (errorText !== "") {
            errorText += " ";
        }
        errorText += "Оплата недоступна: " + (bankError !== "" ? bankError : "данные банка не загружены.");
    }

    if (orderAdminError !== "") {
        if (errorText !== "") {
            errorText += " ";
        }
        errorText += orderAdminError;
    }

    if (ordersError !== "" || bankUnavailable) {
        return { errorText: errorText, unavailable: true, cards: [] };
    }

    const sorted = [];

    for (let i = 0; i < getOrders().length; i++) {
        sorted.push(getOrders()[i]);
    }

    sorted.sort(function (a, b) {
        return a.id - b.id;
    });

    const cards = [];

    for (let i = 0; i < sorted.length; i++) {
        const order = sorted[i];
        const paid = isOrderPaid(order.id);

        if (paymentFilter === "paid" && !paid) {
            continue;
        }

        if (paymentFilter === "unpaid" && paid) {
            continue;
        }

        if (stageFilter !== "all") {
            if (orderAdminError !== "" || getOrderStage(order.id) !== stageFilter) {
                continue;
            }
        }

        const stageError = orderAdminError !== "";
        const stage = stageError ? "" : getOrderStage(order.id);
        const info = nextStageInfo(stage, paid);

        cards.push({
            order: order,
            paid: paid,
            status: getOrderStatus(order.id),
            stage: stage,
            stageError: stageError,
            nextStatus: info.nextStatus,
            nextTitle: info.nextTitle,
            note: info.note
        });
    }

    return { errorText: errorText, unavailable: false, cards: cards };
}
