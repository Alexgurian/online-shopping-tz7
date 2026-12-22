import {
    BANK_INTEREST_PERCENT,
    PAYMENT_DEBIT,
    PAYMENT_CREDIT,
    DEMO_PAID,
    DEMO_CREATED
} from "./constants.js";
import { parsePositiveInteger } from "./validators.js";
import {
    getIsLoggedIn,
    getProfile,
    getBank,
    getBankError,
    commitBank
} from "./store.js";
import { findOrderById } from "./orders.js";
import { priceText } from "./format.js";

function makeBankCopy(state) {
    return {
        userEmail: state.userEmail,
        debitBalance: state.debitBalance,
        creditLimit: state.creditLimit,
        creditDebt: state.creditDebt,
        transactions: state.transactions.slice()
    };
}

function nextBankTransactionId(state) {
    let max = 0;

    for (let i = 0; i < state.transactions.length; i++) {
        if (state.transactions[i].id > max) {
            max = state.transactions[i].id;
        }
    }

    return max + 1;
}

function addBankTransaction(state, type, amount, interest, orderId) {
    state.transactions.push({
        id: nextBankTransactionId(state),
        createdAt: new Date().toISOString(),
        type: type,
        amount: amount,
        interest: interest,
        orderId: orderId,
        debitAfter: state.debitBalance,
        debtAfter: state.creditDebt
    });
}

function calculateInterest(amount) {
    return Math.round(amount * BANK_INTEREST_PERCENT / 100);
}

function bankAccessError() {
    if (!getIsLoggedIn() || getProfile() === null) {
        return "Сначала войдите в личный кабинет.";
    }

    const bank = getBank();

    if (bank === null) {
        return "Счёт недоступен: проверьте сохранённые данные банка.";
    }

    if (bank.userEmail !== getProfile().email) {
        return "Счёт принадлежит другому профилю.";
    }

    return "";
}

export function isPaymentOperation(transaction) {
    if (transaction === null || typeof transaction !== "object") {
        return false;
    }

    if (transaction.type !== PAYMENT_DEBIT && transaction.type !== PAYMENT_CREDIT) {
        return false;
    }

    return Number.isSafeInteger(transaction.orderId) && transaction.orderId >= 1;
}

export function isOrderPaid(orderId) {
    const bank = getBank();

    if (bank === null) {
        return false;
    }

    for (let i = 0; i < bank.transactions.length; i++) {
        const transaction = bank.transactions[i];

        if (isPaymentOperation(transaction) && transaction.orderId === orderId) {
            return true;
        }
    }

    return false;
}

export function getOrderStatus(orderId) {
    if (isOrderPaid(orderId)) {
        return DEMO_PAID;
    }

    return DEMO_CREATED;
}

export function topUpDebit(amountText) {
    const accessError = bankAccessError();

    if (accessError !== "") {
        return { ok: false, message: accessError };
    }

    const bank = getBank();
    const amount = parsePositiveInteger(amountText);

    if (amount === null) {
        return { ok: false, message: "Введите целое положительное число рублей, например 5000." };
    }

    const nextDebit = bank.debitBalance + amount;

    if (!Number.isSafeInteger(nextDebit)) {
        return { ok: false, message: "Сумма слишком большая для безопасного целого." };
    }

    const nextState = makeBankCopy(bank);
    nextState.debitBalance = nextDebit;
    addBankTransaction(nextState, "TOP_UP", amount, 0, null);

    const saveError = commitBank(nextState);

    if (saveError !== "") {
        return { ok: false, message: saveError };
    }

    return { ok: true, message: "" };
}

export function transferCreditToDebit(amountText) {
    const accessError = bankAccessError();

    if (accessError !== "") {
        return { ok: false, message: accessError };
    }

    const bank = getBank();
    const amount = parsePositiveInteger(amountText);

    if (amount === null) {
        return { ok: false, message: "Введите целое положительное число рублей, например 2000." };
    }

    const interest = calculateInterest(amount);
    const totalCost = amount + interest;
    const available = bank.creditLimit - bank.creditDebt;

    if (!Number.isSafeInteger(totalCost) || totalCost > available) {
        return {
            ok: false,
            message: "Недостаточно доступного кредита: нужно " + priceText(totalCost) +
                " (сумма и проценты), доступно " + priceText(available) + "."
        };
    }

    const nextDebit = bank.debitBalance + amount;
    const nextDebt = bank.creditDebt + totalCost;

    if (!Number.isSafeInteger(nextDebit) || !Number.isSafeInteger(nextDebt) || nextDebt > bank.creditLimit) {
        return { ok: false, message: "Операция выходит за лимит или безопасный диапазон чисел." };
    }

    const nextState = makeBankCopy(bank);
    nextState.debitBalance = nextDebit;
    nextState.creditDebt = nextDebt;
    addBankTransaction(nextState, "CREDIT_TO_DEBIT", amount, interest, null);

    const saveError = commitBank(nextState);

    if (saveError !== "") {
        return { ok: false, message: saveError };
    }

    return { ok: true, message: "" };
}

export function repayDebitToCredit(amountText) {
    const accessError = bankAccessError();

    if (accessError !== "") {
        return { ok: false, message: accessError };
    }

    const bank = getBank();

    if (bank.creditDebt === 0) {
        return { ok: false, message: "Долга нет — погашать нечего." };
    }

    const amount = parsePositiveInteger(amountText);

    if (amount === null) {
        return { ok: false, message: "Введите целое положительное число рублей, например 1000." };
    }

    if (amount > bank.creditDebt) {
        return { ok: false, message: "Сумма больше текущего долга." };
    }

    if (amount > bank.debitBalance) {
        return { ok: false, message: "Недостаточно средств на Debit." };
    }

    const nextState = makeBankCopy(bank);
    nextState.debitBalance = bank.debitBalance - amount;
    nextState.creditDebt = bank.creditDebt - amount;
    addBankTransaction(nextState, "DEBIT_TO_CREDIT", amount, 0, null);

    const saveError = commitBank(nextState);

    if (saveError !== "") {
        return { ok: false, message: saveError };
    }

    return { ok: true, message: "" };
}

export function payOrder(orderId) {
    if (!getIsLoggedIn() || getProfile() === null) {
        return { ok: false, message: "Сначала войдите в личный кабинет." };
    }

    const accessError = bankAccessError();

    if (accessError !== "") {
        return { ok: false, message: accessError };
    }

    const order = findOrderById(orderId);

    if (order === null) {
        return { ok: false, message: "Заказ не найден." };
    }

    const profile = getProfile();

    if (order.userEmail.toLowerCase() !== profile.email) {
        return { ok: false, message: "Заказ принадлежит другому профилю." };
    }

    if (isOrderPaid(order.id)) {
        return { ok: false, message: "Заказ уже оплачен — повторное списание запрещено." };
    }

    if (order.paymentMethod !== "Debit" && order.paymentMethod !== "Credit") {
        return { ok: false, message: "В заказе указан недопустимый способ оплаты." };
    }

    const total = order.total;

    if (!Number.isSafeInteger(total) || total <= 0) {
        return { ok: false, message: "В заказе некорректная сумма." };
    }

    const bank = getBank();
    const nextState = makeBankCopy(bank);

    if (order.paymentMethod === "Debit") {
        if (bank.debitBalance < total) {
            return {
                ok: false,
                message: "Недостаточно средств на Debit: нужно " + priceText(total) +
                    ", доступно " + priceText(bank.debitBalance) + "."
            };
        }

        nextState.debitBalance = bank.debitBalance - total;
        addBankTransaction(nextState, PAYMENT_DEBIT, total, 0, order.id);
    } else {
        const interest = calculateInterest(total);
        const totalCost = total + interest;
        const available = bank.creditLimit - bank.creditDebt;

        if (!Number.isSafeInteger(totalCost) || totalCost > available) {
            return {
                ok: false,
                message: "Недостаточно доступного кредита: нужно " + priceText(totalCost) +
                    ", доступно " + priceText(available) + "."
            };
        }

        nextState.creditDebt = bank.creditDebt + totalCost;
        addBankTransaction(nextState, PAYMENT_CREDIT, total, interest, order.id);
    }

    const saveError = commitBank(nextState);

    if (saveError !== "") {
        return { ok: false, message: saveError };
    }

    return { ok: true, message: "Учебная оплата выполнена." };
}

export function buildBankView() {
    const profile = getProfile();

    if (!getIsLoggedIn() || profile === null) {
        return {
            loggedIn: false,
            available: false,
            message: "",
            debit: 0,
            limit: 0,
            debt: 0,
            availableCredit: 0,
            transactions: []
        };
    }

    const bank = getBank();
    const bankError = getBankError();

    if (bankError !== "" || bank === null) {
        return {
            loggedIn: true,
            available: false,
            message: bankError !== "" ? bankError : "Счёт недоступен: проверьте сохранённые данные банка.",
            debit: 0,
            limit: 0,
            debt: 0,
            availableCredit: 0,
            transactions: []
        };
    }

    return {
        loggedIn: true,
        available: true,
        message: "",
        debit: bank.debitBalance,
        limit: bank.creditLimit,
        debt: bank.creditDebt,
        availableCredit: bank.creditLimit - bank.creditDebt,
        transactions: bank.transactions
    };
}
