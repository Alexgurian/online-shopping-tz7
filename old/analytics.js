function readAnalyticsBank() {
    let raw;

    try {
        raw = localStorage.getItem("os_bank");
    } catch (error) {
        return { error: "Не удалось прочитать os_bank из localStorage.", transactions: [] };
    }

    if (raw === null) {
        return { error: "", transactions: [] };
    }

    let data;

    try {
        data = JSON.parse(raw);
    } catch (error) {
        return { error: "Сохранённый os_bank повреждён: JSON не читается.", transactions: [] };
    }

    if (data === null || typeof data !== "object" || Array.isArray(data) || !Array.isArray(data.transactions)) {
        return { error: "Сохранённый os_bank имеет неверный формат.", transactions: [] };
    }

    return { error: "", transactions: data.transactions };
}

function isPaymentOperation(transaction) {
    if (transaction === null || typeof transaction !== "object") {
        return false;
    }

    if (transaction.type !== "PAYMENT_DEBIT" && transaction.type !== "PAYMENT_CREDIT") {
        return false;
    }

    return Number.isSafeInteger(transaction.orderId) && transaction.orderId >= 1;
}

function calculateAnalytics(catalog, ordersList, transactions) {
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

    if (top.length > 5) {
        top.length = 5;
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

function buildAnalytics() {
    if (catalogError !== "" || catalogState === null) {
        return {
            error: "Аналитика недоступна: " + (catalogError !== "" ? catalogError : "каталог не загружен."),
            data: null
        };
    }

    if (ordersError !== "") {
        return { error: "Аналитика недоступна: " + ordersError, data: null };
    }

    const bank = readAnalyticsBank();

    if (bank.error !== "") {
        return { error: "Аналитика недоступна: " + bank.error, data: null };
    }

    return { error: "", data: calculateAnalytics(catalogState, orders, bank.transactions) };
}

function formatAverage(value) {
    const rounded = Math.round(value * 100) / 100;
    let whole = Math.floor(rounded);
    let cents = Math.round((rounded - whole) * 100);

    if (cents === 100) {
        whole++;
        cents = 0;
    }

    const wholeText = priceText(whole);
    let text = wholeText.slice(0, wholeText.length - 2).trim();

    if (cents > 0) {
        let fraction = cents < 10 ? "0" + cents : String(cents);
        fraction = fraction.replace(/0+$/, "");
        text += "," + fraction;
    }

    return text + " ₽";
}
