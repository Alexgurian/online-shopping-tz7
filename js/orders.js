import {
    MIN_NAME_LENGTH,
    MIN_ADDRESS_LENGTH,
    DEMO_CREATED
} from "./constants.js";
import { isValidPaymentMethod, isValidQuantity } from "./validators.js";
import {
    getProfile,
    getIsLoggedIn,
    getCart,
    getOrders,
    getOrdersError,
    commitOrders
} from "./store.js";
import { findProduct } from "./catalog.js";
import { clearCart } from "./cart.js";
import { priceText } from "./format.js";

export function nextOrderId() {
    const orders = getOrders();
    let max = 0;

    for (let i = 0; i < orders.length; i++) {
        if (orders[i].id > max) {
            max = orders[i].id;
        }
    }

    return max + 1;
}

export function findOrderById(orderId) {
    const orders = getOrders();

    for (let i = 0; i < orders.length; i++) {
        if (orders[i].id === orderId) {
            return orders[i];
        }
    }

    return null;
}

export function findUnavailableCartProduct() {
    const cart = getCart();

    for (let i = 0; i < cart.length; i++) {
        const product = findProduct(cart[i].productId);

        if (product === null || product.isArchived) {
            return { productId: cart[i].productId, product: product };
        }
    }

    return null;
}

export function getHistoryOrders(email) {
    const orders = getOrders();
    const ownOrders = [];
    const target = typeof email === "string" ? email.toLowerCase() : "";

    for (let i = 0; i < orders.length; i++) {
        if (orders[i].userEmail.toLowerCase() === target) {
            ownOrders.push(orders[i]);
        }
    }

    ownOrders.sort(function (a, b) {
        return b.id - a.id;
    });

    return ownOrders;
}

export function prepareCheckout() {
    if (getCart().length === 0) {
        return { ok: false, message: "Добавьте товары в корзину.", view: "cart" };
    }

    if (!getIsLoggedIn() || getProfile() === null) {
        return {
            ok: false,
            message: "Сначала войдите в личный кабинет — оформление доступно после учебного входа.",
            view: "cart"
        };
    }

    if (getOrdersError() !== "") {
        return {
            ok: false,
            message: "Сохранённые заказы повреждены — оформление недоступно, чтобы не перезаписать историю.",
            view: "cart"
        };
    }

    const unavailable = findUnavailableCartProduct();

    if (unavailable !== null) {
        const title = unavailable.product === null ? "ID " + unavailable.productId : "«" + unavailable.product.name + "» (ID " + unavailable.productId + ")";

        return {
            ok: false,
            message: "Товар " + title + " в архиве и недоступен для покупки. Удалите позицию из корзины или восстановите товар.",
            view: "cart"
        };
    }

    return { ok: true, message: "", view: "checkout" };
}

export function createOrder(data) {
    const input = data === null || typeof data !== "object" ? {} : data;
    const name = typeof input.name === "string" ? input.name.trim() : "";
    const address = typeof input.address === "string" ? input.address.trim() : "";
    const paymentMethod = input.paymentMethod === undefined ? null : input.paymentMethod;
    const profile = getProfile();
    const cart = getCart();
    const orders = getOrders();

    if (!getIsLoggedIn() || profile === null) {
        return {
            ok: false,
            message: "Сначала войдите в личный кабинет.",
            flash: "",
            order: null,
            cartCleared: false
        };
    }

    if (cart.length === 0) {
        return {
            ok: false,
            message: "Добавьте товары в корзину.",
            flash: "",
            order: null,
            cartCleared: false
        };
    }

    if (getOrdersError() !== "") {
        return {
            ok: false,
            message: "Сохранённые заказы повреждены — новый заказ не создан, чтобы не перезаписать историю.",
            flash: "",
            order: null,
            cartCleared: false
        };
    }

    if (name.length < MIN_NAME_LENGTH) {
        return {
            ok: false,
            message: "Имя получателя: минимум 2 символа.",
            flash: "",
            order: null,
            cartCleared: false
        };
    }

    if (address.length < MIN_ADDRESS_LENGTH) {
        return {
            ok: false,
            message: "Адрес доставки: минимум 5 символов.",
            flash: "",
            order: null,
            cartCleared: false
        };
    }

    if (!isValidPaymentMethod(paymentMethod)) {
        return {
            ok: false,
            message: "Выберите способ оплаты: Debit или Credit.",
            flash: "",
            order: null,
            cartCleared: false
        };
    }

    const snapshot = [];
    let total = 0;

    for (let i = 0; i < cart.length; i++) {
        const position = cart[i];
        const product = findProduct(position.productId);

        if (product === null) {
            return {
                ok: false,
                message: "Товар с ID " + position.productId + " не найден в каталоге.",
                flash: "",
                order: null,
                cartCleared: false
            };
        }

        if (product.isArchived) {
            return {
                ok: false,
                message: "Товар «" + product.name + "» (ID " + product.id +
                    ") в архиве и недоступен для покупки. Удалите позицию из корзины или восстановите товар.",
                flash: "",
                order: null,
                cartCleared: false
            };
        }

        if (!isValidQuantity(position.quantity)) {
            return {
                ok: false,
                message: "Количество товара должно быть целым положительным числом.",
                flash: "",
                order: null,
                cartCleared: false
            };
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
        return {
            ok: false,
            message: "Корзина пуста.",
            flash: "",
            order: null,
            cartCleared: false
        };
    }

    const order = {
        id: nextOrderId(),
        createdAt: new Date().toISOString(),
        userEmail: profile.email,
        items: snapshot,
        total: total,
        paymentMethod: paymentMethod,
        status: DEMO_CREATED
    };

    const nextOrders = [];

    for (let i = 0; i < orders.length; i++) {
        nextOrders.push(orders[i]);
    }

    nextOrders.push(order);

    if (commitOrders(nextOrders) !== "") {
        return {
            ok: false,
            message: "Не удалось сохранить заказ. Корзина не очищена, попробуйте ещё раз.",
            flash: "",
            order: null,
            cartCleared: false
        };
    }

    const cartCleared = clearCart() === "";
    const flash = cartCleared
        ? "Заказ №" + order.id + " • " + priceText(order.total) + " • DEMO_CREATED. Учебный заказ создан. Оплата не выполнялась."
        : "Заказ №" + order.id + " создан, но корзину не удалось очистить. Очистите её вручную.";

    return {
        ok: true,
        message: "",
        flash: flash,
        order: order,
        cartCleared: cartCleared
    };
}

export function buildCheckoutView() {
    const cart = getCart();
    const lines = [];
    let total = 0;

    if (cart.length === 0) {
        return { empty: true, lines: lines, total: total };
    }

    for (let i = 0; i < cart.length; i++) {
        const position = cart[i];
        const product = findProduct(position.productId);

        if (product === null) {
            continue;
        }

        const sum = product.price * position.quantity;
        total += sum;
        lines.push({ name: product.name, quantity: position.quantity, sum: sum });
    }

    return { empty: false, lines: lines, total: total };
}
