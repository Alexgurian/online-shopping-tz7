import { getCart, commitCart, getIsLoggedIn } from "./store.js";
import { findProduct, findActiveProduct } from "./catalog.js";

const UNAVAILABLE_WARNING = "В корзине есть недоступные товары (архив). Оформление заказа будет отклонено, пока вы не удалите их или не восстановите товар.";

function copyPositions(list) {
    const result = [];

    for (let i = 0; i < list.length; i++) {
        result.push({
            productId: list[i].productId,
            quantity: list[i].quantity
        });
    }

    return result;
}

export function findPosition(productId) {
    const cart = getCart();

    for (let i = 0; i < cart.length; i++) {
        if (cart[i].productId === productId) {
            return cart[i];
        }
    }

    return null;
}

export function addPosition(productId) {
    if (findActiveProduct(productId) === null) {
        return false;
    }

    const next = copyPositions(getCart());
    const position = findPosition(productId);

    if (position === null) {
        next.push({ productId: productId, quantity: 1 });
    } else {
        for (let i = 0; i < next.length; i++) {
            if (next[i].productId === productId) {
                next[i].quantity++;
                break;
            }
        }
    }

    commitCart(next);
    return true;
}

export function changeQuantity(productId, delta) {
    const position = findPosition(productId);

    if (position === null) {
        return false;
    }

    const quantity = position.quantity + delta;
    const cart = getCart();
    const next = [];
    let changed = false;

    for (let i = 0; i < cart.length; i++) {
        if (!changed && cart[i].productId === productId) {
            changed = true;
            if (quantity >= 1) {
                next.push({ productId: productId, quantity: quantity });
            }
        } else {
            next.push({
                productId: cart[i].productId,
                quantity: cart[i].quantity
            });
        }
    }

    commitCart(next);
    return true;
}

export function removePosition(productId) {
    const position = findPosition(productId);

    if (position === null) {
        return false;
    }

    const cart = getCart();
    const next = [];
    let removed = false;

    for (let i = 0; i < cart.length; i++) {
        if (!removed && cart[i].productId === productId) {
            removed = true;
        } else {
            next.push({
                productId: cart[i].productId,
                quantity: cart[i].quantity
            });
        }
    }

    commitCart(next);
    return true;
}

export function clearCart() {
    return commitCart([]);
}

export function buildCartView() {
    const cart = getCart();
    const lines = [];
    let units = 0;
    let total = 0;
    let hasUnavailable = false;

    for (let i = 0; i < cart.length; i++) {
        const position = cart[i];
        const product = findProduct(position.productId);

        if (product === null) {
            hasUnavailable = true;
            lines.push({
                kind: "missing",
                productId: position.productId,
                product: null,
                quantity: position.quantity,
                sum: 0
            });
            continue;
        }

        if (product.isArchived) {
            hasUnavailable = true;
            lines.push({
                kind: "archived",
                productId: position.productId,
                product: product,
                quantity: position.quantity,
                sum: 0
            });
            continue;
        }

        const sum = product.price * position.quantity;
        units += position.quantity;
        total += sum;
        lines.push({
            kind: "item",
            productId: position.productId,
            product: product,
            quantity: position.quantity,
            sum: sum
        });
    }

    return {
        positions: cart.length,
        units: units,
        total: total,
        empty: cart.length === 0,
        loggedIn: getIsLoggedIn(),
        hasUnavailable: hasUnavailable,
        warning: hasUnavailable ? UNAVAILABLE_WARNING : "",
        lines: lines
    };
}
