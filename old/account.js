let profile = null;
let isLoggedIn = false;
let orders = [];

const registerForm = document.querySelector("#register-form");
const registerName = document.querySelector("#register-name");
const registerEmail = document.querySelector("#register-email");
const registerMessage = document.querySelector("#register-message");

const loginForm = document.querySelector("#login-form");
const loginEmail = document.querySelector("#login-email");
const loginMessage = document.querySelector("#login-message");

const checkoutForm = document.querySelector("#checkout-form");
const checkoutName = document.querySelector("#checkout-name");
const checkoutAddress = document.querySelector("#checkout-address");
const checkoutMessage = document.querySelector("#checkout-message");
const checkoutItemsBox = document.querySelector("#checkout-items");
const checkoutTotalValue = document.querySelector("#checkout-total-value");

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

function setNodeMessage(node, text) {
    if (node !== null) {
        node.textContent = text;
    }
}

function initAccount() {
    profile = loadProfileFromStorage();
    orders = loadOrdersFromStorage();
    initBank();
    if (ordersError !== "") {
        storageError = ordersError;
    }
    showStorageError();
    drawAccount();
    drawHistory();
}

function countProfileOrders() {
    if (profile === null) {
        return 0;
    }

    let count = 0;

    for (let i = 0; i < orders.length; i++) {
        if (orders[i].userEmail.toLowerCase() === profile.email) {
            count++;
        }
    }

    return count;
}

function updateAuthStatus() {
    if (authStatus === null) {
        return;
    }

    if (isLoggedIn && profile !== null) {
        authStatus.textContent = profile.name;
    } else {
        authStatus.textContent = "Гость";
    }
}

function drawAccount() {
    if (accountForms === null || accountCard === null || profileExists === null) {
        return;
    }

    if (isLoggedIn && profile !== null) {
        accountForms.hidden = true;
        accountCard.hidden = false;
        profileExists.hidden = true;

        accountNameBox.textContent = profile.name;
        accountEmailBox.textContent = profile.email;

        const count = countProfileOrders();

        if (count === 0) {
            accountOrdersBox.textContent = "У вас пока нет заказов";
        } else {
            accountOrdersBox.textContent = "Оформленных заказов: " + count;
        }
    } else {
        accountForms.hidden = false;
        accountCard.hidden = true;
        profileExists.hidden = profile === null;

        if (profile !== null) {
            profileExists.textContent = "Профиль уже создан (" + profile.email + "). Войдите — повторная регистрация его не перезапишет.";
        }
    }

    updateAuthStatus();
}

function logout() {
    isLoggedIn = false;
    if (typeof resetAdminMode === "function") {
        resetAdminMode();
    }
    setNodeMessage(registerMessage, "");
    setNodeMessage(loginMessage, "");
    setNodeMessage(checkoutMessage, "");
    drawAccount();
    drawHistory();
    showView("account");
}

function formatOrderDate(value) {
    const date = new Date(value);

    if (isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function makeOrderCard(order) {
    const status = getOrderStatus(order);
    const card = document.createElement("article");
    card.className = "order-card";

    const head = document.createElement("div");
    head.className = "order-head";
    head.appendChild(el("strong", "order-number", "Заказ №" + order.id));
    head.appendChild(el("span", status === "DEMO_PAID" ? "order-status paid" : "order-status", status));
    card.appendChild(head);

    const meta = document.createElement("p");
    meta.className = "order-meta";
    meta.textContent = formatOrderDate(order.createdAt) + " • Оплата: " + order.paymentMethod;
    card.appendChild(meta);

    const items = document.createElement("div");
    items.className = "order-items";

    for (let i = 0; i < order.items.length; i++) {
        const item = order.items[i];
        const row = document.createElement("div");
        row.className = "order-item";
        row.appendChild(el("span", "order-item-name", item.name + " × " + item.quantity));
        row.appendChild(el("span", "order-item-sum", priceText(item.price * item.quantity)));
        items.appendChild(row);
    }

    card.appendChild(items);
    card.appendChild(el("p", "order-total", "Итого: " + priceText(order.total)));

    if (status !== "DEMO_PAID") {
        const actions = document.createElement("div");
        actions.className = "order-actions";
        const payButton = el("button", "order-pay-button", "Оплатить");
        payButton.type = "button";
        payButton.addEventListener("click", function () {
            payOrder(order.id);
        });
        actions.appendChild(payButton);
        card.appendChild(actions);
    }

    return card;
}

function showHistoryMessage(text) {
    historyFlash.hidden = false;
    historyFlash.textContent = text;
}

function drawHistory() {
    if (historyBox === null || historyLogin === null) {
        return;
    }

    if (!isLoggedIn || profile === null) {
        historyBox.textContent = "";
        historyLogin.hidden = false;
        historyFlash.hidden = true;
        historyFlash.textContent = "";
        return;
    }

    historyLogin.hidden = true;
    historyBox.textContent = "";

    const ownOrders = [];

    for (let i = 0; i < orders.length; i++) {
        if (orders[i].userEmail.toLowerCase() === profile.email) {
            ownOrders.push(orders[i]);
        }
    }

    ownOrders.sort(function (a, b) {
        return b.id - a.id;
    });

    if (ownOrders.length === 0) {
        historyBox.appendChild(el("p", "empty", "У вас пока нет заказов"));
        return;
    }

    for (let i = 0; i < ownOrders.length; i++) {
        historyBox.appendChild(makeOrderCard(ownOrders[i]));
    }
}

function drawCheckout() {
    if (checkoutItemsBox === null || checkoutTotalValue === null) {
        return;
    }

    checkoutItemsBox.textContent = "";

    let total = 0;

    if (cart.length === 0) {
        checkoutItemsBox.appendChild(el("p", "empty", "Корзина пуста"));
        checkoutTotalValue.textContent = priceText(0);
        return;
    }

    for (let i = 0; i < cart.length; i++) {
        const position = cart[i];
        const product = findProduct(position.productId);

        if (product === null) {
            continue;
        }

        const sum = product.price * position.quantity;
        total += sum;

        const row = document.createElement("div");
        row.className = "checkout-item";
        row.appendChild(el("span", "checkout-item-name", product.name + " × " + position.quantity));
        row.appendChild(el("span", "checkout-item-sum", priceText(sum)));
        checkoutItemsBox.appendChild(row);
    }

    checkoutTotalValue.textContent = priceText(total);
}

function nextOrderId() {
    let max = 0;

    for (let i = 0; i < orders.length; i++) {
        if (orders[i].id > max) {
            max = orders[i].id;
        }
    }

    return max + 1;
}

function findUnavailableCartProduct() {
    for (let i = 0; i < cart.length; i++) {
        const product = findProduct(cart[i].productId);

        if (product === null || product.isArchived) {
            return { productId: cart[i].productId, product: product };
        }
    }

    return null;
}

function openCheckout() {
    if (cart.length === 0) {
        setNodeMessage(cartMessage, "Добавьте товары в корзину.");
        showView("cart");
        return;
    }

    if (!isLoggedIn || profile === null) {
        setNodeMessage(cartMessage, "Сначала войдите в личный кабинет — оформление доступно после учебного входа.");
        showView("cart");
        return;
    }

    if (ordersError !== "") {
        setNodeMessage(cartMessage, "Сохранённые заказы повреждены — оформление недоступно, чтобы не перезаписать историю.");
        showView("cart");
        return;
    }

    const unavailable = findUnavailableCartProduct();

    if (unavailable !== null) {
        const title = unavailable.product === null ? "ID " + unavailable.productId : "«" + unavailable.product.name + "» (ID " + unavailable.productId + ")";
        setNodeMessage(cartMessage, "Товар " + title + " в архиве и недоступен для покупки. Удалите позицию из корзины или восстановите товар.");
        showView("cart");
        return;
    }

    setNodeMessage(cartMessage, "");
    setNodeMessage(checkoutMessage, "");
    checkoutForm.reset();
    checkoutName.value = profile.name;
    checkoutAddress.value = "";
    drawCheckout();
    showView("checkout");
}

function handleCheckoutSubmit(event) {
    event.preventDefault();

    if (!isLoggedIn || profile === null) {
        setNodeMessage(checkoutMessage, "Сначала войдите в личный кабинет.");
        return;
    }

    if (cart.length === 0) {
        setNodeMessage(checkoutMessage, "Добавьте товары в корзину.");
        return;
    }

    if (ordersError !== "") {
        setNodeMessage(checkoutMessage, "Сохранённые заказы повреждены — новый заказ не создан, чтобы не перезаписать историю.");
        return;
    }

    const name = checkoutName.value.trim();
    const address = checkoutAddress.value.trim();
    const payment = document.querySelector('input[name="payment"]:checked');

    if (name.length < 2) {
        setNodeMessage(checkoutMessage, "Имя получателя: минимум 2 символа.");
        return;
    }

    if (address.length < 5) {
        setNodeMessage(checkoutMessage, "Адрес доставки: минимум 5 символов.");
        return;
    }

    if (payment === null) {
        setNodeMessage(checkoutMessage, "Выберите способ оплаты: Debit или Credit.");
        return;
    }

    const snapshot = [];
    let total = 0;

    for (let i = 0; i < cart.length; i++) {
        const position = cart[i];
        const product = findProduct(position.productId);

        if (product === null) {
            setNodeMessage(checkoutMessage, "Товар с ID " + position.productId + " не найден в каталоге.");
            return;
        }

        if (product.isArchived) {
            setNodeMessage(checkoutMessage, "Товар «" + product.name + "» (ID " + product.id +
                ") в архиве и недоступен для покупки. Удалите позицию из корзины или восстановите товар.");
            return;
        }

        if (!Number.isInteger(position.quantity) || position.quantity < 1) {
            setNodeMessage(checkoutMessage, "Количество товара должно быть целым положительным числом.");
            return;
        }

        snapshot.push({
            productId: product.id,
            name: product.name,
            price: product.price,
            quantity: position.quantity
        });

        total += product.price * position.quantity;
    }

    if (snapshot.length === 0) {
        setNodeMessage(checkoutMessage, "Корзина пуста.");
        return;
    }

    const order = {
        id: nextOrderId(),
        createdAt: new Date().toISOString(),
        userEmail: profile.email,
        items: snapshot,
        total: total,
        paymentMethod: payment.value,
        status: "DEMO_CREATED"
    };

    const nextOrders = [];

    for (let i = 0; i < orders.length; i++) {
        nextOrders.push(orders[i]);
    }

    nextOrders.push(order);

    if (!saveOrdersToStorage(nextOrders)) {
        showStorageError();
        setNodeMessage(checkoutMessage, "Не удалось сохранить заказ. Корзина не очищена, попробуйте ещё раз.");
        return;
    }

    orders = nextOrders;

    const cartSnapshot = [];

    for (let i = 0; i < cart.length; i++) {
        cartSnapshot.push(cart[i]);
    }

    cart.length = 0;
    const cartSaved = saveCartToStorage();

    if (!cartSaved) {
        for (let i = 0; i < cartSnapshot.length; i++) {
            cart.push(cartSnapshot[i]);
        }
        showStorageError();
    }

    drawCart();
    drawCheckout();
    drawAccount();
    drawHistory();
    if (typeof refreshAdminViews === "function") {
        refreshAdminViews();
    }
    showView("history");

    historyFlash.hidden = false;

    if (cartSaved) {
        historyFlash.textContent = "Заказ №" + order.id + " • " + priceText(order.total) +
            " • DEMO_CREATED. Учебный заказ создан. Оплата не выполнялась.";
    } else {
        historyFlash.textContent = "Заказ №" + order.id + " создан, но корзину не удалось очистить. Очистите её вручную.";
    }

    checkoutForm.reset();
    setNodeMessage(checkoutMessage, "");
}

registerForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const name = registerName.value.trim();
    const email = registerEmail.value.trim().toLowerCase();

    if (profile !== null) {
        setNodeMessage(registerMessage, "Профиль уже создан. Войдите с сохранённым email — повторная регистрация его не перезапишет.");
        return;
    }

    if (name.length < 2) {
        setNodeMessage(registerMessage, "Имя должно содержать не менее двух символов.");
        return;
    }

    if (email === "") {
        setNodeMessage(registerMessage, "Введите email.");
        return;
    }

    if (!registerEmail.checkValidity()) {
        setNodeMessage(registerMessage, "Введите корректный email, например alexey.student.demo@gmail.com.");
        return;
    }

    const newProfile = { name: name, email: email };

    if (!saveProfileToStorage(newProfile)) {
        showStorageError();
        setNodeMessage(registerMessage, "Не удалось сохранить профиль в браузере.");
        return;
    }

    profile = newProfile;
    isLoggedIn = true;
    if (typeof resetAdminMode === "function") {
        resetAdminMode();
    }
    registerForm.reset();
    setNodeMessage(registerMessage, "");
    setNodeMessage(loginMessage, "");
    initBank();
    drawAccount();
    drawHistory();
    showView("account");
});

loginForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const email = loginEmail.value.trim().toLowerCase();

    if (email === "") {
        setNodeMessage(loginMessage, "Введите email.");
        return;
    }

    if (profile === null) {
        setNodeMessage(loginMessage, "Профиль не найден. Сначала зарегистрируйтесь.");
        return;
    }

    if (email !== profile.email) {
        setNodeMessage(loginMessage, "Профиль не найден.");
        return;
    }

    isLoggedIn = true;
    if (typeof resetAdminMode === "function") {
        resetAdminMode();
    }
    loginForm.reset();
    setNodeMessage(loginMessage, "");
    setNodeMessage(registerMessage, "");
    initBank();
    drawAccount();
    drawHistory();
    showView("account");
});

checkoutForm.addEventListener("submit", handleCheckoutSubmit);

document.querySelector("#checkout-button").addEventListener("click", openCheckout);
document.querySelector("#back-to-cart").addEventListener("click", function () {
    showView("cart");
});
document.querySelector("#account-history").addEventListener("click", function () {
    showView("history");
});
document.querySelector("#account-bank").addEventListener("click", function () {
    showView("bank");
});
document.querySelector("#logout-button").addEventListener("click", logout);
