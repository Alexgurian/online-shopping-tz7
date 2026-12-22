export function priceText(price) {
    const digits = String(price);
    let result = "";
    let count = 0;

    for (let i = digits.length - 1; i >= 0; i--) {
        result = digits[i] + result;
        count++;
        if (count % 3 === 0 && i > 0) {
            result = " " + result;
        }
    }

    return result + " ₽";
}

export function formatOrderDate(value) {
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

export function formatAverage(value) {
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

export function fulfillmentTitle(status) {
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

export function bankTypeTitle(type) {
    if (type === "TOP_UP") {
        return "Пополнение Debit";
    }
    if (type === "CREDIT_TO_DEBIT") {
        return "Перевод Credit → Debit";
    }
    if (type === "DEBIT_TO_CREDIT") {
        return "Погашение Debit → Credit";
    }
    if (type === "PAYMENT_DEBIT") {
        return "Оплата заказа с Debit";
    }
    if (type === "PAYMENT_CREDIT") {
        return "Оплата заказа с Credit";
    }
    return type;
}
