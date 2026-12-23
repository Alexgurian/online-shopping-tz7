import { priceText, formatOrderDate, formatAverage, bankTypeTitle, fulfillmentTitle } from "./format.js";

const categoryFilters = document.querySelector("#category-filters");
const catalogBox = document.querySelector("#catalog");
const counter = document.querySelector("#count");
const detailsBox = document.querySelector("#details");
const filtersButton = document.querySelector("#filters");

const promoBox = document.querySelector("#promo");
const promoImage = document.querySelector("#promo-image");
const promoName = document.querySelector("#promo-name");
const promoDescription = document.querySelector("#promo-description");
const promoPrice = document.querySelector("#promo-price");
const promoSlider = document.querySelector(".slider");

const cartBox = document.querySelector("#cart");
const cartPositions = document.querySelector("#cart-positions");
const cartUnits = document.querySelector("#cart-units");
const cartTotal = document.querySelector("#cart-total");
const cartWarning = document.querySelector("#cart-warning");
const cartBadge = document.querySelector("#cart-badge");
const clearCartButton = document.querySelector("#clear-cart");
const checkoutButton = document.querySelector("#checkout-button");
const totalsBox = document.querySelector(".totals");

const searchInput = document.querySelector("#search");
const priceMinInput = document.querySelector("#price-min");
const priceMaxInput = document.querySelector("#price-max");
const navButtons = document.querySelectorAll(".nav-button");
const storageMessage = document.querySelector("#storage-message");
const noticeBox = document.querySelector("#notice");
const loginNote = document.querySelector("#login-note");

const accountForms = document.querySelector("#account-forms");
const accountCard = document.querySelector("#account-card");
const profileExists = document.querySelector("#profile-exists");
const accountNameBox = document.querySelector("#account-name");
const accountEmailBox = document.querySelector("#account-email");
const accountOrdersBox = document.querySelector("#account-orders");
const authStatus = document.querySelector("#auth-status");

const historyFlash = document.querySelector("#history-flash");
const historyBox = document.querySelector("#history");
const historyLogin = document.querySelector("#history-login");

const checkoutItemsBox = document.querySelector("#checkout-items");
const checkoutTotalValue = document.querySelector("#checkout-total-value");

const bankMessage = document.querySelector("#bank-message");
const bankLogin = document.querySelector("#bank-login");
const bankContent = document.querySelector("#bank-content");
const bankDebitValue = document.querySelector("#bank-debit");
const bankLimitValue = document.querySelector("#bank-limit");
const bankDebtValue = document.querySelector("#bank-debt");
const bankAvailableValue = document.querySelector("#bank-available");
const bankHistoryBox = document.querySelector("#bank-history");

const adminLock = document.querySelector("#admin-lock");
const adminLockMessage = document.querySelector("#admin-lock-message");
const adminApp = document.querySelector("#admin-app");
const adminTabs = document.querySelectorAll(".admin-tab");

const adminSections = {
    products: document.querySelector("#admin-section-products"),
    categories: document.querySelector("#admin-section-categories"),
    orders: document.querySelector("#admin-section-orders"),
    analytics: document.querySelector("#admin-section-analytics")
};

const productsSummary = document.querySelector("#products-summary");
const productsTableWrap = document.querySelector("#products-table-wrap");
const productsBody = document.querySelector("#products-body");

const productFormTitle = document.querySelector("#product-form-title");
const productEditingId = document.querySelector("#product-editing-id");
const productNameInput = document.querySelector("#product-name");
const productCategorySelect = document.querySelector("#product-category");
const productPriceInput = document.querySelector("#product-price");

const categoriesList = document.querySelector("#categories-list");

const ordersFilterPayment = document.querySelector("#orders-filter-payment");
const ordersFilterStage = document.querySelector("#orders-filter-stage");
const adminOrdersList = document.querySelector("#admin-orders-list");

const analyticsMessage = document.querySelector("#analytics-message");
const analyticsContent = document.querySelector("#analytics-content");
const analyticsActive = document.querySelector("#analytics-active");
const analyticsArchived = document.querySelector("#analytics-archived");
const analyticsTotalOrders = document.querySelector("#analytics-total-orders");
const analyticsPaid = document.querySelector("#analytics-paid");
const analyticsUnpaid = document.querySelector("#analytics-unpaid");
const analyticsSales = document.querySelector("#analytics-sales");
const analyticsAverage = document.querySelector("#analytics-average");
const analyticsUnits = document.querySelector("#analytics-units");
const analyticsTop = document.querySelector("#analytics-top");

function el(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
}

function productPhoto(id) {
    const photo = el("span", "photo photo-" + id, "");

    if (id > 9) {
        photo.className = "placeholder";
        photo.textContent = "Полка";
    }

    return photo;
}

function makeCategoryButton(category, title, activeCategory) {
    const button = el("button", activeCategory === category ? "cat active" : "cat", title);
    button.type = "button";
    button.setAttribute("data-cat", category);
    return button;
}

function makeCard(item) {
    const card = el("article", "card", "");
    const open = el("button", "product-link", "");
    open.setAttribute("data-action", "select");
    open.setAttribute("data-product-id", String(item.id));
    open.setAttribute("data-cat", item.category);
    open.appendChild(productPhoto(item.id));
    open.appendChild(el("strong", "card-name", item.name));
    open.appendChild(el("span", "card-meta", item.category + " • ID " + item.id));

    const bottom = el("div", "buy", "");
    bottom.appendChild(el("strong", "card-price", priceText(item.price)));
    const add = el("button", "quick", "В корзину");
    add.setAttribute("data-action", "quick-add");
    add.setAttribute("data-product-id", String(item.id));
    add.setAttribute("aria-label", "В корзину — " + item.name);
    bottom.appendChild(add);

    card.appendChild(open);
    card.appendChild(bottom);
    return card;
}

function makeMinusButton(productId) {
    const button = el("button", "small-button", "−");
    button.setAttribute("data-action", "minus");
    button.setAttribute("data-product-id", String(productId));
    return button;
}

function makePlusButton(productId) {
    const button = el("button", "small-button", "+");
    button.setAttribute("data-action", "plus");
    button.setAttribute("data-product-id", String(productId));
    return button;
}

function makeRemoveButton(productId) {
    const button = el("button", "small-button danger", "Удалить");
    button.setAttribute("data-action", "remove");
    button.setAttribute("data-product-id", String(productId));
    return button;
}

function makeCartRow(product, quantity, sum) {
    const row = document.createElement("div");
    row.className = "cart-row";
    row.setAttribute("data-id", String(product.id));

    const info = document.createElement("div");
    info.className = "cart-info";
    info.appendChild(productPhoto(product.id));
    info.appendChild(el("strong", "cart-name", product.name));
    info.appendChild(el("span", "cart-meta",
        "ID " + product.id + " • " + priceText(product.price) +
        " × " + quantity + " = " + priceText(sum)));
    row.appendChild(info);

    const actions = document.createElement("div");
    actions.className = "cart-actions";
    actions.appendChild(makeMinusButton(product.id));
    actions.appendChild(makePlusButton(product.id));
    actions.appendChild(makeRemoveButton(product.id));
    row.appendChild(actions);

    return row;
}

function makeUnavailableRow(productId, title, meta) {
    const row = document.createElement("div");
    row.className = "cart-row unavailable";
    row.setAttribute("data-id", String(productId));

    const info = document.createElement("div");
    info.className = "cart-info";
    info.appendChild(productPhoto(productId));
    info.appendChild(el("strong", "cart-name", title));
    info.appendChild(el("span", "cart-meta", meta));
    row.appendChild(info);

    const actions = document.createElement("div");
    actions.className = "cart-actions";
    actions.appendChild(makeRemoveButton(productId));
    row.appendChild(actions);

    return row;
}

function updateCartSummary(view) {
    const empty = view.empty === true;

    if (cartBadge !== null) {
        cartBadge.textContent = String(view.units);
    }

    if (clearCartButton !== null) {
        clearCartButton.hidden = empty;
    }

    if (checkoutButton !== null) {
        checkoutButton.hidden = empty;
        checkoutButton.textContent = view.loggedIn ? "Оформить заказ" : "Войти и оформить";
    }

    if (totalsBox !== null) {
        totalsBox.hidden = empty;
    }
}

function makeOrderCard(item) {
    const order = item.order;
    const status = item.status;
    const card = document.createElement("article");
    card.className = "order-card";

    const head = document.createElement("div");
    head.className = "order-head";
    head.appendChild(el("strong", "order-number", "Заказ №" + order.id));
    head.appendChild(el("span", status === "DEMO_PAID" ? "order-status paid" : "order-status", status));
    card.appendChild(head);

    if (item.stageVisible === true) {
        head.appendChild(el("span", "stage-badge", fulfillmentTitle(item.stage)));
    }

    card.appendChild(el("p", "order-meta", formatOrderDate(order.createdAt) + " • Оплата: " + order.paymentMethod));

    const items = document.createElement("div");
    items.className = "order-items";

    for (let i = 0; i < order.items.length; i++) {
        const orderItem = order.items[i];
        const row = document.createElement("div");
        row.className = "order-item";
        row.appendChild(el("span", "order-item-name", orderItem.name + " × " + orderItem.quantity));
        row.appendChild(el("span", "order-item-sum", priceText(orderItem.price * orderItem.quantity)));
        items.appendChild(row);
    }

    card.appendChild(items);
    card.appendChild(el("p", "order-total", "Итого: " + priceText(order.total)));

    if (status !== "DEMO_PAID") {
        const actions = document.createElement("div");
        actions.className = "order-actions";
        const payButton = el("button", "order-pay-button", "Оплатить");
        payButton.type = "button";
        payButton.setAttribute("data-action", "pay");
        payButton.setAttribute("data-order-id", String(order.id));
        actions.appendChild(payButton);
        card.appendChild(actions);
    }

    return card;
}

function makeProductRow(product) {
    const row = document.createElement("tr");
    row.setAttribute("data-product-id", String(product.id));

    const idCell = document.createElement("td");
    idCell.textContent = String(product.id);
    row.appendChild(idCell);

    const nameCell = document.createElement("td");
    nameCell.textContent = product.name;
    row.appendChild(nameCell);

    const categoryCell = document.createElement("td");
    categoryCell.textContent = product.category;
    row.appendChild(categoryCell);

    const priceCell = document.createElement("td");
    priceCell.className = "admin-price-cell";
    priceCell.textContent = priceText(product.price);
    row.appendChild(priceCell);

    const stateCell = document.createElement("td");
    stateCell.appendChild(el("span",
        product.isArchived ? "state-badge archived" : "state-badge active",
        product.isArchived ? "В архиве" : "Активен"));
    row.appendChild(stateCell);

    const actionsCell = document.createElement("td");
    const actions = document.createElement("div");
    actions.className = "admin-row-actions";

    const editButton = el("button", "small-button", "Изменить");
    editButton.type = "button";
    editButton.setAttribute("data-action", "edit");
    editButton.setAttribute("data-product-id", String(product.id));
    actions.appendChild(editButton);

    const archiveButton = el("button", "small-button", product.isArchived ? "Восстановить" : "В архив");
    archiveButton.type = "button";
    archiveButton.setAttribute("data-action", "archive");
    archiveButton.setAttribute("data-product-id", String(product.id));
    actions.appendChild(archiveButton);

    const deleteButton = el("button", "small-button danger", "Удалить");
    deleteButton.type = "button";
    deleteButton.setAttribute("data-action", "delete");
    deleteButton.setAttribute("data-product-id", String(product.id));
    actions.appendChild(deleteButton);

    actionsCell.appendChild(actions);
    row.appendChild(actionsCell);

    return row;
}

function makeStageButton(orderId, nextStatus, title) {
    const button = el("button", "order-stage-button", title);
    button.type = "button";
    button.setAttribute("data-action", "stage");
    button.setAttribute("data-order-id", String(orderId));
    button.setAttribute("data-next-status", nextStatus);
    return button;
}

function stageIsBroken(card) {
    if (card.stage === "") {
        return true;
    }

    if (card.stageError === true) {
        return true;
    }

    return typeof card.stageError === "string" && card.stageError !== "";
}

function makeAdminOrderCard(card) {
    const order = card.order;
    const node = document.createElement("article");
    node.className = "order-card admin-order-card";
    node.setAttribute("data-order-id", String(order.id));

    const head = document.createElement("div");
    head.className = "order-head";
    head.appendChild(el("strong", "order-number", "Заказ №" + order.id));
    head.appendChild(el("span", card.paid ? "order-status paid" : "order-status", card.status));

    const broken = stageIsBroken(card);

    if (broken) {
        head.appendChild(el("span", "stage-badge stage-error", "стадия: ошибка данных"));
    } else {
        head.appendChild(el("span", "stage-badge stage-" + card.stage.toLowerCase(), card.stage));
    }

    node.appendChild(head);

    node.appendChild(el("p", "order-meta",
        formatOrderDate(order.createdAt) + " • Покупатель: " + order.userEmail +
        " • Способ оплаты: " + order.paymentMethod + " • " + (card.paid ? "оплачен" : "не оплачен")));

    const items = document.createElement("div");
    items.className = "order-items";

    for (let i = 0; i < order.items.length; i++) {
        const item = order.items[i];
        const row = document.createElement("div");
        row.className = "order-item";
        row.appendChild(el("span", "order-item-name",
            item.name + " (ID " + item.productId + ") × " + item.quantity + " по " + priceText(item.price)));
        row.appendChild(el("span", "order-item-sum", priceText(item.price * item.quantity)));
        items.appendChild(row);
    }

    node.appendChild(items);
    node.appendChild(el("p", "order-total", "Итого: " + priceText(order.total)));

    if (broken) {
        return node;
    }

    const actions = document.createElement("div");
    actions.className = "order-actions admin-order-actions";

    if (card.nextTitle !== "") {
        actions.appendChild(makeStageButton(order.id, card.nextStatus, card.nextTitle));
    } else if (card.note !== "") {
        actions.appendChild(el("span", "order-stage-note", card.note));
    }

    node.appendChild(actions);
    return node;
}

function makeTopProductRow(place, product) {
    const row = document.createElement("div");
    row.className = "analytics-top-row";
    row.appendChild(el("span", "analytics-top-place", String(place)));
    row.appendChild(el("span", "analytics-top-id", "ID " + product.productId));
    row.appendChild(el("span", "analytics-top-name", product.name));
    row.appendChild(el("span", "analytics-top-qty", product.quantity + " шт."));
    return row;
}

function drawBankHistory(transactions) {
    if (bankHistoryBox === null) {
        return;
    }

    bankHistoryBox.textContent = "";

    if (transactions.length === 0) {
        bankHistoryBox.appendChild(el("p", "empty", "Операций пока нет"));
        return;
    }

    for (let i = transactions.length - 1; i >= 0; i--) {
        const transaction = transactions[i];
        const row = document.createElement("div");
        row.className = "bank-history-item";

        const head = document.createElement("div");
        head.className = "bank-history-head";
        head.appendChild(el("strong", "bank-history-number", "№" + transaction.id));
        head.appendChild(el("span", "bank-history-type",
            transaction.type + " · " + bankTypeTitle(transaction.type)));
        head.appendChild(el("span", "bank-history-amount", priceText(transaction.amount)));
        row.appendChild(head);

        let meta = formatOrderDate(transaction.createdAt) +
            " • проценты: " + priceText(transaction.interest);

        if (transaction.orderId !== null) {
            meta += " • заказ №" + transaction.orderId;
        }

        meta += " • Debit: " + priceText(transaction.debitAfter) +
            " • долг: " + priceText(transaction.debtAfter);

        row.appendChild(el("p", "bank-history-meta", meta));
        bankHistoryBox.appendChild(row);
    }
}

function fillCategoryOptions(categories) {
    productCategorySelect.textContent = "";

    for (let i = 0; i < categories.length; i++) {
        const option = document.createElement("option");
        option.value = categories[i];
        option.textContent = categories[i];
        productCategorySelect.appendChild(option);
    }
}

export function showView(name) {
    if (noticeBox !== null) {
        noticeBox.hidden = true;
    }

    if (loginNote !== null && name !== "account") {
        loginNote.hidden = true;
    }

    if (historyFlash !== null && name !== "history") {
        historyFlash.hidden = true;
    }

    const views = document.querySelectorAll(".view");
    const activeName = name === "checkout" ? "cart" : name;

    for (let i = 0; i < views.length; i++) {
        views[i].hidden = views[i].id !== "view-" + name;
    }

    for (let i = 0; i < navButtons.length; i++) {
        if (navButtons[i].getAttribute("data-view") === activeName) {
            navButtons[i].classList.add("active");
        } else {
            navButtons[i].classList.remove("active");
        }
    }

    window.scrollTo(0, 0);
}

export function showAdminTab(tabName) {
    for (let i = 0; i < adminTabs.length; i++) {
        if (adminTabs[i].getAttribute("data-admin-tab") === tabName) {
            adminTabs[i].classList.add("active");
        } else {
            adminTabs[i].classList.remove("active");
        }
    }

    for (let key in adminSections) {
        if (Object.prototype.hasOwnProperty.call(adminSections, key) && adminSections[key] !== null) {
            adminSections[key].hidden = key !== tabName;
        }
    }
}

export function setMessage(selector, text) {
    const node = document.querySelector(selector);

    if (node !== null) {
        node.textContent = text;
    }
}

export function showAdminMessage(selector, text, ok) {
    const node = document.querySelector(selector);

    if (node === null) {
        return;
    }

    node.className = ok ? "message success" : "message";
    node.textContent = text;
}

export function showStorageError(text) {
    if (storageMessage === null || text === "") {
        return;
    }

    storageMessage.textContent = text;
    storageMessage.hidden = false;
}

export function showHistoryMessage(text, ok) {
    if (historyFlash === null) {
        return;
    }

    historyFlash.className = ok ? "message success" : "message";
    historyFlash.hidden = false;
    historyFlash.textContent = text;
}

export function hideHistoryMessage() {
    if (historyFlash === null) {
        return;
    }

    historyFlash.hidden = true;
    historyFlash.textContent = "";
}

export function readInput(selector) {
    const node = document.querySelector(selector);

    if (node === null) {
        return "";
    }

    return node.value;
}

export function setInput(selector, value) {
    const node = document.querySelector(selector);

    if (node !== null) {
        node.value = value;
    }
}

export function resetForm(selector) {
    const node = document.querySelector(selector);

    if (node !== null) {
        node.reset();
    }
}

export function resetFilterInputs() {
    if (searchInput !== null) {
        searchInput.value = "";
    }

    if (priceMinInput !== null) {
        priceMinInput.value = "";
    }

    if (priceMaxInput !== null) {
        priceMaxInput.value = "";
    }
}

export function getCheckedPayment() {
    const node = document.querySelector('input[name="payment"]:checked');

    if (node === null) {
        return null;
    }

    return node.value;
}

export function getOrderFilters() {
    return {
        payment: ordersFilterPayment === null ? "all" : ordersFilterPayment.value,
        stage: ordersFilterStage === null ? "all" : ordersFilterStage.value
    };
}

export function getProductCategoryValue() {
    if (productCategorySelect === null) {
        return "";
    }

    return productCategorySelect.value;
}

export function isViewVisible(name) {
    const node = document.querySelector("#view-" + name);
    return node !== null && !node.hidden;
}

export function drawCategoryFilters(view) {
    if (categoryFilters === null) {
        return;
    }

    categoryFilters.textContent = "";
    categoryFilters.appendChild(makeCategoryButton("all", "Все товары", view.category));

    if (!view.available) {
        return;
    }

    for (let i = 0; i < view.categories.length; i++) {
        categoryFilters.appendChild(
            makeCategoryButton(view.categories[i], view.categories[i], view.category));
    }
}

export function drawCatalog(view) {
    if (catalogBox === null) {
        return;
    }

    if (!view.available) {
        catalogBox.textContent = "Каталог недоступен: " +
            (view.error !== "" ? view.error : "данные не загружены.");

        if (counter !== null) {
            counter.textContent = "Найдено: 0";
        }

        return;
    }

    catalogBox.textContent = "";

    if (filtersButton !== null) {
        filtersButton.classList.toggle("active", view.priceFiltered === true);
    }

    if (view.items.length === 0) {
        const empty = el("div", "empty", "По вашему запросу ничего не найдено. ");

        if (view.emptyKind === "catalog") {
            empty.textContent = "В каталоге пока нет товаров.";
        } else {
            const reset = el("button", "", "Показать все товары");
            reset.setAttribute("data-action", "reset-filters");
            empty.appendChild(reset);
        }

        catalogBox.appendChild(empty);
    } else {
        for (let i = 0; i < view.items.length; i++) {
            catalogBox.appendChild(makeCard(view.items[i]));
        }
    }

    if (counter !== null) {
        counter.textContent = String(view.count);
    }
}

export function drawPromo(view) {
    if (promoBox === null) {
        return;
    }

    promoBox.hidden = view.visible !== true;

    if (promoBox.hidden) {
        return;
    }

    if (promoSlider !== null) {
        promoSlider.hidden = view.total < 2;
    }

    const offer = view.offer;

    if (offer === null || offer === undefined) {
        return;
    }

    if (promoName !== null) {
        promoName.textContent = offer.name;
    }

    if (promoDescription !== null) {
        promoDescription.textContent = typeof offer.description === "string" ? offer.description : "";
    }

    if (promoPrice !== null) {
        promoPrice.textContent = priceText(offer.price);
    }

    if (promoImage !== null) {
        promoImage.className = "photo photo-" + offer.id;
    }
}

export function drawDetails(view) {
    if (detailsBox === null) {
        return;
    }

    detailsBox.textContent = "";

    if (view.state === "empty") {
        detailsBox.appendChild(el("p", "empty", "Товар не выбран"));
        return;
    }

    if (view.state !== "product" || view.product === null) {
        detailsBox.appendChild(el("p", "empty", "Товар недоступен"));
        return;
    }

    const product = view.product;
    const description = typeof product.description === "string" && product.description.trim() !== ""
        ? product.description
        : "Описание не указано";

    detailsBox.appendChild(productPhoto(product.id));
    detailsBox.appendChild(el("p", "note", product.category + " • ID " + product.id));
    detailsBox.appendChild(el("h2", "", product.name));
    detailsBox.appendChild(el("p", "", description));
    detailsBox.appendChild(el("strong", "card-price", priceText(product.price)));
}

export function drawCart(view) {
    if (cartBox === null) {
        return;
    }

    cartBox.textContent = "";

    if (view.empty === true) {
        cartBox.appendChild(el("p", "empty", "Корзина пуста"));
    }

    for (let i = 0; i < view.lines.length; i++) {
        const line = view.lines[i];

        if (line.kind === "missing") {
            cartBox.appendChild(makeUnavailableRow(line.productId,
                "Товар ID " + line.productId,
                "Товар не найден в каталоге — недоступен для покупки. Удалите позицию."));
            continue;
        }

        if (line.kind === "archived") {
            cartBox.appendChild(makeUnavailableRow(line.product.id, line.product.name,
                "ID " + line.product.id + " • " + priceText(line.product.price) + " × " + line.quantity +
                " — товар в архиве и недоступен для покупки. Удалите позицию или восстановите товар."));
            continue;
        }

        cartBox.appendChild(makeCartRow(line.product, line.quantity, line.sum));
    }

    if (cartWarning !== null) {
        cartWarning.hidden = !view.hasUnavailable;
        cartWarning.textContent = view.hasUnavailable ? view.warning : "";
    }

    if (cartPositions !== null) {
        cartPositions.textContent = "Позиций: " + view.positions;
    }

    if (cartUnits !== null) {
        cartUnits.textContent = "Единиц: " + view.units;
    }

    if (cartTotal !== null) {
        cartTotal.textContent = "Итого: " + priceText(view.total);
    }

    updateCartSummary(view);
}

export function drawAccount(view) {
    if (accountForms === null || accountCard === null || profileExists === null) {
        return;
    }

    if (view.loggedIn && view.profile !== null) {
        accountForms.hidden = true;
        accountCard.hidden = false;
        profileExists.hidden = true;

        accountNameBox.textContent = view.profile.name;
        accountEmailBox.textContent = view.profile.email;

        if (view.ordersCount === 0) {
            accountOrdersBox.textContent = "У вас пока нет заказов";
        } else {
            accountOrdersBox.textContent = "Оформленных заказов: " + view.ordersCount;
        }
    } else {
        accountForms.hidden = false;
        accountCard.hidden = true;
        profileExists.hidden = !view.exists;

        if (view.exists && view.profile !== null) {
            profileExists.textContent = "Профиль уже создан (" + view.profile.email +
                "). Войдите — повторная регистрация его не перезапишет.";
        }
    }

    updateAuthStatus(view);
}

export function updateAuthStatus(view) {
    if (authStatus === null) {
        return;
    }

    if (view.loggedIn && view.profile !== null) {
        authStatus.textContent = view.profile.name;
    } else {
        authStatus.textContent = "Гость";
    }
}

export function drawHistory(view) {
    if (historyBox === null || historyLogin === null) {
        return;
    }

    if (!view.loggedIn) {
        historyBox.textContent = "";
        historyLogin.hidden = false;
        hideHistoryMessage();
        return;
    }

    historyLogin.hidden = true;
    historyBox.textContent = "";

    if (view.items.length === 0) {
        historyBox.appendChild(el("p", "empty", "У вас пока нет заказов"));
        return;
    }

    for (let i = 0; i < view.items.length; i++) {
        historyBox.appendChild(makeOrderCard(view.items[i]));
    }
}

export function drawCheckout(view) {
    if (checkoutItemsBox === null || checkoutTotalValue === null) {
        return;
    }

    checkoutItemsBox.textContent = "";

    if (view.empty) {
        checkoutItemsBox.appendChild(el("p", "empty", "Корзина пуста"));
        checkoutTotalValue.textContent = priceText(0);
        return;
    }

    for (let i = 0; i < view.lines.length; i++) {
        const line = view.lines[i];
        const row = document.createElement("div");
        row.className = "checkout-item";
        row.appendChild(el("span", "checkout-item-name", line.name + " × " + line.quantity));
        row.appendChild(el("span", "checkout-item-sum", priceText(line.sum)));
        checkoutItemsBox.appendChild(row);
    }

    checkoutTotalValue.textContent = priceText(view.total);
}

export function drawBank(view) {
    if (bankLogin === null || bankContent === null || bankMessage === null) {
        return;
    }

    if (!view.loggedIn) {
        bankLogin.hidden = false;
        bankContent.hidden = true;
        bankMessage.hidden = true;
        return;
    }

    if (!view.available) {
        bankLogin.hidden = true;
        bankContent.hidden = true;
        bankMessage.hidden = false;
        bankMessage.textContent = view.message;
        return;
    }

    bankLogin.hidden = true;
    bankMessage.hidden = true;
    bankContent.hidden = false;

    bankDebitValue.textContent = priceText(view.debit);
    bankLimitValue.textContent = priceText(view.limit);
    bankDebtValue.textContent = priceText(view.debt);
    bankAvailableValue.textContent = priceText(view.availableCredit);

    drawBankHistory(view.transactions);
}

export function drawAdminShell(view) {
    if (adminLock === null || adminApp === null) {
        return;
    }

    adminLock.hidden = view.allowed;
    adminApp.hidden = !view.allowed;

    if (!view.allowed) {
        adminLockMessage.textContent = view.lockMessage;
        return;
    }

    showAdminTab(view.tab);
}

export function drawAdminProducts(view) {
    if (productsBody === null) {
        return;
    }

    productsBody.textContent = "";

    if (!view.available) {
        productsTableWrap.hidden = true;
        productsSummary.textContent = "";
        showAdminMessage("#products-message", view.error, false);
        return;
    }

    productsTableWrap.hidden = false;

    for (let i = 0; i < view.rows.length; i++) {
        productsBody.appendChild(makeProductRow(view.rows[i]));
    }

    productsSummary.textContent = view.summary;
}

export function drawAdminCategories(view) {
    if (categoriesList === null) {
        return;
    }

    categoriesList.textContent = "";

    if (!view.available) {
        showAdminMessage("#categories-message", view.error, false);
        return;
    }

    if (view.categories.length === 0) {
        categoriesList.appendChild(el("p", "empty", "Категорий пока нет"));
        return;
    }

    for (let i = 0; i < view.categories.length; i++) {
        const category = view.categories[i];
        const row = document.createElement("div");
        row.className = "category-row";

        const input = document.createElement("input");
        input.type = "text";
        input.className = "category-name-input";
        input.value = category.name;
        input.setAttribute("aria-label", "Название категории " + category.name);
        row.appendChild(input);

        row.appendChild(el("span", "category-count",
            "товаров: " + category.count + " (с архивными)"));

        const renameButton = el("button", "small-button", "Переименовать");
        renameButton.type = "button";
        renameButton.setAttribute("data-action", "rename");
        renameButton.setAttribute("data-category", category.name);
        row.appendChild(renameButton);

        const deleteButton = el("button", "small-button danger", "Удалить");
        deleteButton.type = "button";
        deleteButton.setAttribute("data-action", "delete");
        deleteButton.setAttribute("data-category", category.name);
        row.appendChild(deleteButton);

        categoriesList.appendChild(row);
    }
}

export function drawAdminOrders(view) {
    if (adminOrdersList === null) {
        return;
    }

    adminOrdersList.textContent = "";
    showAdminMessage("#orders-message", view.errorText, false);

    if (view.unavailable) {
        adminOrdersList.appendChild(el("p", "empty", "Список заказов недоступен из-за ошибки данных"));
        return;
    }

    if (view.cards.length === 0) {
        adminOrdersList.appendChild(el("p", "empty", "Заказов не найдено"));
        return;
    }

    for (let i = 0; i < view.cards.length; i++) {
        adminOrdersList.appendChild(makeAdminOrderCard(view.cards[i]));
    }
}

export function drawAnalytics(result) {
    if (analyticsMessage === null || analyticsContent === null) {
        return;
    }

    if (result.error !== "") {
        analyticsMessage.className = "message";
        analyticsMessage.textContent = result.error;
        analyticsMessage.hidden = false;
        analyticsContent.hidden = true;
        return;
    }

    analyticsMessage.hidden = true;
    analyticsMessage.textContent = "";
    analyticsContent.hidden = false;

    const data = result.data;

    analyticsActive.textContent = String(data.activeProducts);
    analyticsArchived.textContent = String(data.archivedProducts);
    analyticsTotalOrders.textContent = String(data.totalOrders);
    analyticsPaid.textContent = String(data.paidOrders);
    analyticsUnpaid.textContent = String(data.unpaidOrders);
    analyticsSales.textContent = priceText(data.salesSum);
    analyticsAverage.textContent = formatAverage(data.averageOrder);
    analyticsUnits.textContent = String(data.soldUnits);

    analyticsTop.textContent = "";

    if (data.top.length === 0) {
        analyticsTop.appendChild(el("p", "empty", "Продаж пока нет"));
        return;
    }

    for (let i = 0; i < data.top.length; i++) {
        analyticsTop.appendChild(makeTopProductRow(i + 1, data.top[i]));
    }
}

export function drawProductForm(view) {
    productFormTitle.textContent = view.title;
    productEditingId.textContent = view.editingNote;

    if (productCategorySelect !== null && view.categories.length > 0) {
        fillCategoryOptions(view.categories);
        productCategorySelect.value = view.category;
    }

    productNameInput.value = view.name;
    productPriceInput.value = view.price;
}

export function drawProductCategorySelect(view) {
    if (productCategorySelect === null) {
        return;
    }

    productCategorySelect.textContent = "";

    if (view.options.length === 0) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = view.placeholder;
        productCategorySelect.appendChild(option);
        return;
    }

    fillCategoryOptions(view.options);
    productCategorySelect.value = view.value;
}
