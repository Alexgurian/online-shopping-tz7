const BANK_KEY = "os_bank";
const BANK_CREDIT_LIMIT = 30000;
const BANK_START_DEBIT = 10000;
const BANK_INTEREST_PERCENT = 10;
const BANK_TYPES = ["TOP_UP", "CREDIT_TO_DEBIT", "DEBIT_TO_CREDIT", "PAYMENT_DEBIT", "PAYMENT_CREDIT"];

let bankState = null;
let bankError = "";

const bankMessage = document.querySelector("#bank-message");
const bankLogin = document.querySelector("#bank-login");
const bankContent = document.querySelector("#bank-content");
const bankLoginButton = document.querySelector("#bank-login-button");

const bankDebitValue = document.querySelector("#bank-debit");
const bankLimitValue = document.querySelector("#bank-limit");
const bankDebtValue = document.querySelector("#bank-debt");
const bankAvailableValue = document.querySelector("#bank-available");
const bankHistoryBox = document.querySelector("#bank-history");

const topUpForm = document.querySelector("#topup-form");
const topUpInput = document.querySelector("#topup-amount");
const topUpMessage = document.querySelector("#topup-message");

const creditTransferForm = document.querySelector("#credit-transfer-form");
const creditTransferInput = document.querySelector("#credit-transfer-amount");
const creditTransferMessage = document.querySelector("#credit-transfer-message");

const repayForm = document.querySelector("#repay-form");
const repayInput = document.querySelector("#repay-amount");
const repayMessage = document.querySelector("#repay-message");

function setBankMessage(node, text) {
    if (node !== null) {
        node.textContent = text;
    }
}

function makeInitialBank(email) {
    return {
        userEmail: email,
        debitBalance: BANK_START_DEBIT,
        creditLimit: BANK_CREDIT_LIMIT,
        creditDebt: 0,
        transactions: []
    };
}

function isValidTransaction(transaction) {
    if (transaction === null || typeof transaction !== "object") {
        return false;
    }

    if (!Number.isSafeInteger(transaction.id) || transaction.id < 1) {
        return false;
    }

    if (typeof transaction.createdAt !== "string" || transaction.createdAt.trim() === "") {
        return false;
    }

    if (BANK_TYPES.indexOf(transaction.type) === -1) {
        return false;
    }

    if (!Number.isSafeInteger(transaction.amount) || transaction.amount < 1) {
        return false;
    }

    if (!Number.isSafeInteger(transaction.interest) || transaction.interest < 0) {
        return false;
    }

    if (!Number.isSafeInteger(transaction.debitAfter) || transaction.debitAfter < 0) {
        return false;
    }

    if (!Number.isSafeInteger(transaction.debtAfter) || transaction.debtAfter < 0) {
        return false;
    }

    if (transaction.type === "PAYMENT_DEBIT" || transaction.type === "PAYMENT_CREDIT") {
        if (!Number.isSafeInteger(transaction.orderId) || transaction.orderId < 1) {
            return false;
        }
    } else if (transaction.orderId !== null) {
        return false;
    }

    return true;
}

function isValidBankState(state, email) {
    if (state === null || typeof state !== "object") {
        return false;
    }

    if (typeof state.userEmail !== "string" || state.userEmail.toLowerCase() !== email) {
        return false;
    }

    if (!Number.isSafeInteger(state.debitBalance) || state.debitBalance < 0) {
        return false;
    }

    if (state.creditLimit !== BANK_CREDIT_LIMIT) {
        return false;
    }

    if (!Number.isSafeInteger(state.creditDebt) || state.creditDebt < 0 || state.creditDebt > state.creditLimit) {
        return false;
    }

    if (!Array.isArray(state.transactions)) {
        return false;
    }

    const paidOrders = {};

    for (let i = 0; i < state.transactions.length; i++) {
        const transaction = state.transactions[i];

        if (!isValidTransaction(transaction)) {
            return false;
        }

        if (transaction.type === "PAYMENT_DEBIT" || transaction.type === "PAYMENT_CREDIT") {
            if (paidOrders[transaction.orderId] === true) {
                return false;
            }
            paidOrders[transaction.orderId] = true;
        }
    }

    if (state.transactions.length > 0) {
        const last = state.transactions[state.transactions.length - 1];

        if (last.debitAfter !== state.debitBalance || last.debtAfter !== state.creditDebt) {
            return false;
        }
    }

    return true;
}

function loadBankFromStorage(email) {
    bankError = "";

    let raw;

    try {
        raw = localStorage.getItem(BANK_KEY);
    } catch (error) {
        bankError = "Не удалось прочитать счета из localStorage.";
        return false;
    }

    if (raw === null) {
        return null;
    }

    try {
        const data = JSON.parse(raw);

        if (!isValidBankState(data, email)) {
            bankError = "Сохранённые счета повреждены. Начальные значения не подставляю, чтобы не потерять данные.";
            return false;
        }

        return data;
    } catch (error) {
        bankError = "Сохранённые счета повреждены: JSON не читается.";
        return false;
    }
}

function initBank() {
    bankError = "";

    if (profile === null) {
        bankState = null;
        drawBank();
        return;
    }

    if (bankState !== null && bankState.userEmail === profile.email) {
        drawBank();
        return;
    }

    const loaded = loadBankFromStorage(profile.email);

    if (loaded === false) {
        bankState = null;
        drawBank();
        return;
    }

    if (loaded === null) {
        const initial = makeInitialBank(profile.email);

        if (!writeStorage(BANK_KEY, initial)) {
            bankState = null;
            bankError = "Не удалось сохранить начальные счета в браузере.";
            showStorageError();
            drawBank();
            return;
        }

        bankState = initial;
    } else {
        bankState = loaded;
    }

    drawBank();
}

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

function commitBankState(nextState) {
    if (profile === null || !isValidBankState(nextState, profile.email)) {
        return "Операция нарушила бы целостность счетов.";
    }

    if (!writeStorage(BANK_KEY, nextState)) {
        showStorageError();
        return "Не удалось сохранить операцию. Счета не изменены.";
    }

    bankState = nextState;
    return "";
}

function parseAmount(text) {
    const raw = String(text).trim();

    if (raw === "") {
        return null;
    }

    if (!/^\d+$/.test(raw)) {
        return null;
    }

    const value = Number(raw);

    if (!Number.isSafeInteger(value) || value <= 0) {
        return null;
    }

    return value;
}

function bankAccessError() {
    if (!isLoggedIn || profile === null) {
        return "Сначала войдите в личный кабинет.";
    }

    if (bankState === null) {
        return "Счёт недоступен: проверьте сохранённые данные банка.";
    }

    if (bankState.userEmail !== profile.email) {
        return "Счёт принадлежит другому профилю.";
    }

    return "";
}

function topUpDebit(event) {
    event.preventDefault();
    setBankMessage(topUpMessage, "");

    const accessError = bankAccessError();

    if (accessError !== "") {
        setBankMessage(topUpMessage, accessError);
        return;
    }

    const amount = parseAmount(topUpInput.value);

    if (amount === null) {
        setBankMessage(topUpMessage, "Введите целое положительное число рублей, например 5000.");
        return;
    }

    const nextDebit = bankState.debitBalance + amount;

    if (!Number.isSafeInteger(nextDebit)) {
        setBankMessage(topUpMessage, "Сумма слишком большая для безопасного целого.");
        return;
    }

    const nextState = makeBankCopy(bankState);
    nextState.debitBalance = nextDebit;
    addBankTransaction(nextState, "TOP_UP", amount, 0, null);

    const saveError = commitBankState(nextState);

    if (saveError !== "") {
        setBankMessage(topUpMessage, saveError);
        return;
    }

    topUpInput.value = "";
    drawBank();
}

function transferCreditToDebit(event) {
    event.preventDefault();
    setBankMessage(creditTransferMessage, "");

    const accessError = bankAccessError();

    if (accessError !== "") {
        setBankMessage(creditTransferMessage, accessError);
        return;
    }

    const amount = parseAmount(creditTransferInput.value);

    if (amount === null) {
        setBankMessage(creditTransferMessage, "Введите целое положительное число рублей, например 2000.");
        return;
    }

    const interest = Math.round(amount * BANK_INTEREST_PERCENT / 100);
    const totalCost = amount + interest;
    const available = bankState.creditLimit - bankState.creditDebt;

    if (!Number.isSafeInteger(totalCost) || totalCost > available) {
        setBankMessage(creditTransferMessage,
            "Недостаточно доступного кредита: нужно " + priceText(totalCost) +
            " (сумма и проценты), доступно " + priceText(available) + ".");
        return;
    }

    const nextDebit = bankState.debitBalance + amount;
    const nextDebt = bankState.creditDebt + totalCost;

    if (!Number.isSafeInteger(nextDebit) || !Number.isSafeInteger(nextDebt) || nextDebt > bankState.creditLimit) {
        setBankMessage(creditTransferMessage, "Операция выходит за лимит или безопасный диапазон чисел.");
        return;
    }

    const nextState = makeBankCopy(bankState);
    nextState.debitBalance = nextDebit;
    nextState.creditDebt = nextDebt;
    addBankTransaction(nextState, "CREDIT_TO_DEBIT", amount, interest, null);

    const saveError = commitBankState(nextState);

    if (saveError !== "") {
        setBankMessage(creditTransferMessage, saveError);
        return;
    }

    creditTransferInput.value = "";
    drawBank();
}

function repayDebitToCredit(event) {
    event.preventDefault();
    setBankMessage(repayMessage, "");

    const accessError = bankAccessError();

    if (accessError !== "") {
        setBankMessage(repayMessage, accessError);
        return;
    }

    if (bankState.creditDebt === 0) {
        setBankMessage(repayMessage, "Долга нет — погашать нечего.");
        return;
    }

    const amount = parseAmount(repayInput.value);

    if (amount === null) {
        setBankMessage(repayMessage, "Введите целое положительное число рублей, например 1000.");
        return;
    }

    if (amount > bankState.creditDebt) {
        setBankMessage(repayMessage, "Сумма больше текущего долга.");
        return;
    }

    if (amount > bankState.debitBalance) {
        setBankMessage(repayMessage, "Недостаточно средств на Debit.");
        return;
    }

    const nextState = makeBankCopy(bankState);
    nextState.debitBalance = bankState.debitBalance - amount;
    nextState.creditDebt = bankState.creditDebt - amount;
    addBankTransaction(nextState, "DEBIT_TO_CREDIT", amount, 0, null);

    const saveError = commitBankState(nextState);

    if (saveError !== "") {
        setBankMessage(repayMessage, saveError);
        return;
    }

    repayInput.value = "";
    drawBank();
}

function findOrderById(orderId) {
    for (let i = 0; i < orders.length; i++) {
        if (orders[i].id === orderId) {
            return orders[i];
        }
    }

    return null;
}

function isOrderPaid(orderId) {
    if (bankState === null) {
        return false;
    }

    for (let i = 0; i < bankState.transactions.length; i++) {
        const transaction = bankState.transactions[i];

        if (transaction.type !== "PAYMENT_DEBIT" && transaction.type !== "PAYMENT_CREDIT") {
            continue;
        }

        if (transaction.orderId === orderId) {
            return true;
        }
    }

    return false;
}

function getOrderStatus(order) {
    if (isOrderPaid(order.id)) {
        return "DEMO_PAID";
    }

    return "DEMO_CREATED";
}

function payOrder(orderId) {
    if (!isLoggedIn || profile === null) {
        showHistoryMessage("Сначала войдите в личный кабинет.");
        return;
    }

    const accessError = bankAccessError();

    if (accessError !== "") {
        showHistoryMessage(accessError);
        return;
    }

    const order = findOrderById(orderId);

    if (order === null) {
        showHistoryMessage("Заказ не найден.");
        return;
    }

    if (order.userEmail.toLowerCase() !== profile.email) {
        showHistoryMessage("Заказ принадлежит другому профилю.");
        return;
    }

    if (isOrderPaid(order.id)) {
        showHistoryMessage("Заказ уже оплачен — повторное списание запрещено.");
        return;
    }

    if (order.paymentMethod !== "Debit" && order.paymentMethod !== "Credit") {
        showHistoryMessage("В заказе указан недопустимый способ оплаты.");
        return;
    }

    const total = order.total;

    if (!Number.isSafeInteger(total) || total <= 0) {
        showHistoryMessage("В заказе некорректная сумма.");
        return;
    }

    const nextState = makeBankCopy(bankState);

    if (order.paymentMethod === "Debit") {
        if (bankState.debitBalance < total) {
            showHistoryMessage("Недостаточно средств на Debit: нужно " + priceText(total) +
                ", доступно " + priceText(bankState.debitBalance) + ".");
            return;
        }

        nextState.debitBalance = bankState.debitBalance - total;
        addBankTransaction(nextState, "PAYMENT_DEBIT", total, 0, order.id);
    } else {
        const interest = Math.round(total * BANK_INTEREST_PERCENT / 100);
        const totalCost = total + interest;
        const available = bankState.creditLimit - bankState.creditDebt;

        if (!Number.isSafeInteger(totalCost) || totalCost > available) {
            showHistoryMessage("Недостаточно доступного кредита: нужно " + priceText(totalCost) +
                ", доступно " + priceText(available) + ".");
            return;
        }

        nextState.creditDebt = bankState.creditDebt + totalCost;
        addBankTransaction(nextState, "PAYMENT_CREDIT", total, interest, order.id);
    }

    const saveError = commitBankState(nextState);

    if (saveError !== "") {
        showHistoryMessage(saveError);
        return;
    }

    showHistoryMessage("Учебная оплата выполнена.");
    drawBank();
    drawHistory();
    drawAccount();
    if (typeof refreshAdminViews === "function") {
        refreshAdminViews();
    }
}

function bankTypeTitle(type) {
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

function drawBankHistory() {
    if (bankHistoryBox === null) {
        return;
    }

    bankHistoryBox.textContent = "";

    if (bankState === null) {
        return;
    }

    if (bankState.transactions.length === 0) {
        bankHistoryBox.appendChild(el("p", "empty", "Операций пока нет"));
        return;
    }

    for (let i = bankState.transactions.length - 1; i >= 0; i--) {
        const transaction = bankState.transactions[i];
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

function drawBank() {
    if (bankLogin === null || bankContent === null || bankMessage === null) {
        return;
    }

    if (!isLoggedIn || profile === null) {
        bankLogin.hidden = false;
        bankContent.hidden = true;
        bankMessage.hidden = true;
        return;
    }

    if (bankError !== "" || bankState === null) {
        bankLogin.hidden = true;
        bankContent.hidden = true;
        bankMessage.hidden = false;
        bankMessage.textContent = bankError !== "" ? bankError : "Счёт недоступен: проверьте сохранённые данные банка.";
        return;
    }

    bankLogin.hidden = true;
    bankMessage.hidden = true;
    bankContent.hidden = false;

    bankDebitValue.textContent = priceText(bankState.debitBalance);
    bankLimitValue.textContent = priceText(bankState.creditLimit);
    bankDebtValue.textContent = priceText(bankState.creditDebt);
    bankAvailableValue.textContent = priceText(bankState.creditLimit - bankState.creditDebt);

    drawBankHistory();
}

if (topUpForm !== null) {
    topUpForm.addEventListener("submit", topUpDebit);
}

if (creditTransferForm !== null) {
    creditTransferForm.addEventListener("submit", transferCreditToDebit);
}

if (repayForm !== null) {
    repayForm.addEventListener("submit", repayDebitToCredit);
}

if (bankLoginButton !== null) {
    bankLoginButton.addEventListener("click", function () {
        showView("account");
    });
}
