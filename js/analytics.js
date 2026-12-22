import { ANALYTICS_TOP_LIMIT } from "./constants.js";
import {
    getCatalog,
    getCatalogError,
    getOrders,
    getOrdersError,
    getBank,
    getBankError
} from "./store.js";
import { isPaymentOperation } from "./bank.js";

export function calculateAnalytics(catalog, ordersList, transactions) {
    let activeProducts = 0;
    let archivedProducts = 0;

    for (let i = 0; i < catalog.products.length; i++) {
        if (catalog.products[i].isArchived) {
            archivedProducts++;
        } else {
            activeProducts++;
        }
    }

    const orderIds = {};

    for (let i = 0; i < ordersList.length; i++) {
        orderIds[ordersList[i].id] = true;
    }

    const paidIds = {};

    for (let i = 0; i < transactions.length; i++) {
        const transaction = transactions[i];

        if (isPaymentOperation(transaction) && orderIds[transaction.orderId] === true) {
            paidIds[transaction.orderId] = true;
        }
    }

    let paidOrders = 0;
    let unpaidOrders = 0;
    let salesSum = 0;
    let soldUnits = 0;
    const byProduct = {};

    for (let i = 0; i < ordersList.length; i++) {
        const order = ordersList[i];

        if (paidIds[order.id] !== true) {
            unpaidOrders++;
            continue;
        }

        paidOrders++;
        salesSum += order.total;

        for (let j = 0; j < order.items.length; j++) {
            const item = order.items[j];
            soldUnits += item.quantity;

            if (byProduct[item.productId] === undefined) {
                byProduct[item.productId] = {
                    productId: item.productId,
                    name: item.name,
                    quantity: 0
                };
            }

            byProduct[item.productId].name = item.name;
            byProduct[item.productId].quantity += item.quantity;
        }
    }

    const top = [];

    for (let key in byProduct) {
        if (Object.prototype.hasOwnProperty.call(byProduct, key)) {
            top.push(byProduct[key]);
        }
    }

    top.sort(function (a, b) {
        if (b.quantity !== a.quantity) {
            return b.quantity - a.quantity;
        }
        return a.productId - b.productId;
    });

    if (top.length > ANALYTICS_TOP_LIMIT) {
        top.length = ANALYTICS_TOP_LIMIT;
    }

    return {
        activeProducts: activeProducts,
        archivedProducts: archivedProducts,
        totalOrders: ordersList.length,
        paidOrders: paidOrders,
        unpaidOrders: unpaidOrders,
        salesSum: salesSum,
        averageOrder: paidOrders === 0 ? 0 : salesSum / paidOrders,
        soldUnits: soldUnits,
        top: top
    };
}

export function buildAnalytics() {
    const catalog = getCatalog();
    const catalogError = getCatalogError();

    if (catalogError !== "" || catalog === null) {
        return {
            error: "Аналитика недоступна: " + (catalogError !== "" ? catalogError : "каталог не загружен."),
            data: null
        };
    }

    const ordersError = getOrdersError();

    if (ordersError !== "") {
        return { error: "Аналитика недоступна: " + ordersError, data: null };
    }

    const bank = getBank();

    if (bank === null) {
        const bankError = getBankError();

        if (bankError !== "") {
            return { error: "Аналитика недоступна: " + bankError + " (os_bank)", data: null };
        }

        return { error: "Аналитика недоступна: счёт os_bank не загружен.", data: null };
    }

    return { error: "", data: calculateAnalytics(catalog, getOrders(), bank.transactions) };
}
