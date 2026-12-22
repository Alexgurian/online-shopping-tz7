const cart = [];

const cartBox = document.querySelector("#cart");
const cartPositions = document.querySelector("#cart-positions");
const cartUnits = document.querySelector("#cart-units");
const cartTotal = document.querySelector("#cart-total");
const cartMessage = document.querySelector("#cart-message");
const cartWarning = document.querySelector("#cart-warning");

function persistCart() {
    if (!saveCartToStorage()) {
        showStorageError();
    }
}

function findPosition(productId) {
    for (let i = 0; i < cart.length; i++) {
        if (cart[i].productId === productId) {
            return cart[i];
        }
    }

    return null;
}

function addPosition(productId) {
    if (findActiveProduct(productId) === null) {
        return false;
    }

    const position = findPosition(productId);

    if (position === null) {
        cart.push({ productId: productId, quantity: 1 });
    } else {
        position.quantity++;
    }

    persistCart();
    return true;
}

function changeQuantity(productId, delta) {
    const position = findPosition(productId);

    if (position === null) {
        return false;
    }

    position.quantity += delta;

    if (position.quantity < 1) {
        removePosition(productId);
    } else {
        persistCart();
    }

    return true;
}

function removePosition(productId) {
    const position = findPosition(productId);

    if (position === null) {
        return false;
    }

    const index = cart.indexOf(position);
    cart.splice(index, 1);
    persistCart();
    return true;
}

function clearCart() {
    cart.length = 0;
    persistCart();
}

function updateCartSummary(positions, units, total) {
    const badge = document.querySelector("#cart-badge");
    const miniPositions = document.querySelector("#mini-positions");
    const miniUnits = document.querySelector("#mini-units");
    const miniTotal = document.querySelector("#mini-total");

    if (badge !== null) {
        badge.textContent = String(units);
    }

    if (miniPositions !== null) {
        miniPositions.textContent = String(positions);
    }

    if (miniUnits !== null) {
        miniUnits.textContent = String(units);
    }

    if (miniTotal !== null) {
        miniTotal.textContent = priceText(total);
    }
}

function makeMinusButton(productId) {
    const button = el("button", "small-button", "−");
    button.addEventListener("click", function () {
        changeQuantity(productId, -1);
        setMessage(cartMessage, "");
        drawCart();
    });
    return button;
}

function makePlusButton(productId) {
    const button = el("button", "small-button", "+");
    button.addEventListener("click", function () {
        changeQuantity(productId, 1);
        setMessage(cartMessage, "");
        drawCart();
    });
    return button;
}

function makeRemoveButton(productId) {
    const button = el("button", "small-button danger", "Удалить");
    button.addEventListener("click", function () {
        removePosition(productId);
        setMessage(cartMessage, "");
        drawCart();
    });
    return button;
}

function makeCartRow(product, position, sum) {
    const row = document.createElement("div");
    row.className = "cart-row";
    row.setAttribute("data-id", String(product.id));

    const info = document.createElement("div");
    info.className = "cart-info";
    info.appendChild(el("strong", "cart-name", product.name));
    info.appendChild(el("span", "cart-meta",
        "ID " + product.id + " • " + priceText(product.price) +
        " × " + position.quantity + " = " + priceText(sum)));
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
    info.appendChild(el("strong", "cart-name", title));
    info.appendChild(el("span", "cart-meta", meta));
    row.appendChild(info);

    const actions = document.createElement("div");
    actions.className = "cart-actions";
    actions.appendChild(makeRemoveButton(productId));
    row.appendChild(actions);

    return row;
}

function drawCart() {
    if (cartBox === null) {
        return;
    }

    cartBox.textContent = "";

    let units = 0;
    let total = 0;
    let hasUnavailable = false;

    if (cart.length === 0) {
        cartBox.appendChild(el("p", "empty", "Корзина пуста"));
    }

    for (let i = 0; i < cart.length; i++) {
        const position = cart[i];
        const product = findProduct(position.productId);

        if (product === null) {
            hasUnavailable = true;
            cartBox.appendChild(makeUnavailableRow(position.productId,
                "Товар ID " + position.productId,
                "Товар не найден в каталоге — недоступен для покупки. Удалите позицию."));
            continue;
        }

        if (product.isArchived) {
            hasUnavailable = true;
            cartBox.appendChild(makeUnavailableRow(product.id, product.name,
                "ID " + product.id + " • " + priceText(product.price) + " × " + position.quantity +
                " — товар в архиве и недоступен для покупки. Удалите позицию или восстановите товар."));
            continue;
        }

        const sum = product.price * position.quantity;
        units += position.quantity;
        total += sum;
        cartBox.appendChild(makeCartRow(product, position, sum));
    }

    if (cartWarning !== null) {
        cartWarning.hidden = !hasUnavailable;
        cartWarning.textContent = hasUnavailable
            ? "В корзине есть недоступные товары (архив). Оформление заказа будет отклонено, пока вы не удалите их или не восстановите товар."
            : "";
    }

    cartPositions.textContent = "Позиций: " + cart.length;
    cartUnits.textContent = "Единиц: " + units;
    cartTotal.textContent = "Итого: " + priceText(total);
    updateCartSummary(cart.length, units, total);
}
