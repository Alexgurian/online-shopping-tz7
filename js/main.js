import {
    showView,
    setMessage,
    showAdminMessage,
    showStorageError,
    showHistoryMessage,
    readInput,
    setInput,
    resetForm,
    resetFilterInputs,
    setSortButtons,
    getCheckedPayment,
    getOrderFilters,
    getProductCategoryValue,
    isViewVisible,
    drawCategoryFilters,
    drawCatalog,
    drawDetails,
    drawCart,
    drawAccount,
    drawHistory,
    drawCheckout,
    drawBank,
    drawAdminShell,
    drawAdminProducts,
    drawAdminCategories,
    drawAdminOrders,
    drawAnalytics,
    drawProductForm,
    drawProductCategorySelect
} from "./ui.js";
import {
    loadCatalog,
    loadOrderAdmin,
    loadCart,
    loadProfile,
    loadOrders,
    loadBank,
    getCatalogError,
    getOrdersError,
    getStorageError,
    setStorageError,
    getProfile,
    getIsLoggedIn,
    getSelectedId,
    getEditingProductId,
    setEditingProductId,
    setActiveAdminTab,
    setCatalogFilters,
    canUseAdmin
} from "./store.js";
import {
    findProduct,
    applyFilters,
    resetFilters,
    setSort,
    selectProduct,
    clearSelection,
    checkSelection,
    getCategoryFiltersView,
    getCatalogView,
    getDetailsView
} from "./catalog.js";
import {
    addPosition,
    changeQuantity,
    removePosition,
    clearCart,
    buildCartView
} from "./cart.js";
import {
    register,
    login,
    logout,
    buildAccountView
} from "./account.js";
import {
    prepareCheckout,
    createOrder,
    getHistoryOrders,
    buildCheckoutView
} from "./orders.js";
import {
    topUpDebit,
    transferCreditToDebit,
    repayDebitToCredit,
    payOrder,
    getOrderStatus,
    buildBankView
} from "./bank.js";
import {
    enterAdminMode,
    resetAdminMode,
    buildAdminView,
    buildAdminProductsView,
    buildAdminCategoriesView,
    buildAdminOrdersView,
    buildCategorySelectView,
    buildProductFormView,
    selectProductForEdit,
    submitProductForm,
    toggleProductArchive,
    deleteProduct,
    addCategory,
    renameCategory,
    deleteCategory,
    changeOrderStage
} from "./admin.js";
import { buildAnalytics } from "./analytics.js";
import { parseIntegerText, parsePositiveIdText, isDigitsOnly } from "./validators.js";
import "./constants.js";
import "./format.js";
import "./storage.js";

const navButtons = document.querySelectorAll(".nav-button");
const miniCartButton = document.querySelector("#mini-cart-button");
const applyButton = document.querySelector("#apply");
const resetButton = document.querySelector("#reset");
const sortUpButton = document.querySelector("#sort-up");
const sortDownButton = document.querySelector("#sort-down");
const showIdButton = document.querySelector("#show-id");
const addToCartButton = document.querySelector("#add-to-cart");
const clearCartButton = document.querySelector("#clear-cart");
const registerForm = document.querySelector("#register-form");
const registerEmailInput = document.querySelector("#register-email");
const loginForm = document.querySelector("#login-form");
const logoutButton = document.querySelector("#logout-button");
const accountHistoryButton = document.querySelector("#account-history");
const accountBankButton = document.querySelector("#account-bank");
const checkoutButton = document.querySelector("#checkout-button");
const backToCartButton = document.querySelector("#back-to-cart");
const checkoutForm = document.querySelector("#checkout-form");
const topUpForm = document.querySelector("#topup-form");
const creditTransferForm = document.querySelector("#credit-transfer-form");
const repayForm = document.querySelector("#repay-form");
const bankLoginButton = document.querySelector("#bank-login-button");
const adminEnterButton = document.querySelector("#admin-enter");
const adminExitButton = document.querySelector("#admin-exit");
const adminLockButton = document.querySelector("#admin-lock-button");
const adminTabs = document.querySelectorAll(".admin-tab");
const productForm = document.querySelector("#product-form");
const productEditByIdButton = document.querySelector("#product-edit-by-id");
const productNewButton = document.querySelector("#product-new");
const categoryAddForm = document.querySelector("#category-add-form");
const ordersFilterPayment = document.querySelector("#orders-filter-payment");
const ordersFilterStage = document.querySelector("#orders-filter-stage");
const categoryFiltersBox = document.querySelector("#category-filters");
const catalogBox = document.querySelector("#catalog");
const cartBox = document.querySelector("#cart");
const historyBox = document.querySelector("#history");
const productsBody = document.querySelector("#products-body");
const categoriesList = document.querySelector("#categories-list");
const adminOrdersList = document.querySelector("#admin-orders-list");

function confirmAction(text) {
    return window.confirm(text);
}

function readIdAttribute(node, name) {
    const raw = node.getAttribute(name);

    if (raw === null) {
        return null;
    }

    return parsePositiveIdText(raw);
}

function openView(name) {
    showView(name);

    if (name === "catalog") {
        renderCatalogView();
    }

    if (name === "cart") {
        renderCartView();
    }

    if (name === "account") {
        renderAccountView();
    }

    if (name === "bank") {
        renderBankView();
    }

    if (name === "history") {
        renderHistoryView();
    }

    if (name === "checkout") {
        renderCheckoutView();
    }

    if (name === "admin") {
        renderAdminView();
    }
}

function renderCatalogView() {
    drawCategoryFilters(getCategoryFiltersView());
    drawCatalog(getCatalogView());
    drawDetails(getDetailsView());
}

function renderCartView() {
    drawCart(buildCartView());
}

function renderAccountView() {
    drawAccount(buildAccountView());
}

function renderBankView() {
    drawBank(buildBankView());
}

function renderHistoryView() {
    const profile = getProfile();

    if (!getIsLoggedIn() || profile === null) {
        drawHistory({ loggedIn: false, items: [] });
        return;
    }

    const ownOrders = getHistoryOrders(profile.email);
    const items = [];

    for (let i = 0; i < ownOrders.length; i++) {
        items.push({
            order: ownOrders[i],
            status: getOrderStatus(ownOrders[i].id)
        });
    }

    drawHistory({ loggedIn: true, items: items });
}

function renderCheckoutView() {
    drawCheckout(buildCheckoutView());
}

function renderAdminOrders() {
    const filters = getOrderFilters();

    drawAdminOrders(buildAdminOrdersView({
        paymentFilter: filters.payment,
        stageFilter: filters.stage
    }));
}

function renderAdminView() {
    const view = buildAdminView();
    drawAdminShell(view);

    if (!view.allowed) {
        return;
    }

    refreshAdminViews();
}

function refreshBuyerViews() {
    const selection = checkSelection();

    if (!selection.ok) {
        setMessage("#details-message", selection.message);
    }

    drawCategoryFilters(getCategoryFiltersView());
    drawCatalog(getCatalogView());
    drawDetails(getDetailsView());
    drawCart(buildCartView());

    if (isViewVisible("checkout")) {
        renderCheckoutView();
    }
}

function refreshAdminViews() {
    if (!canUseAdmin()) {
        return;
    }

    drawProductCategorySelect(buildCategorySelectView(getProductCategoryValue()));
    drawAdminProducts(buildAdminProductsView());
    drawAdminCategories(buildAdminCategoriesView());
    renderAdminOrders();
    drawAnalytics(buildAnalytics());
}

function refreshAfterCatalogChange() {
    refreshBuyerViews();
    refreshAdminViews();
}

function resetProductForm() {
    resetForm("#product-form");
    drawProductForm(buildProductFormView());
}

function applyProductEdit(productId) {
    const result = selectProductForEdit(productId);

    if (!result.ok) {
        showAdminMessage("#products-message", result.message, false);
        return;
    }

    drawProductForm(result.form);
    showAdminMessage("#products-message", result.message, true);
}

function onNavClick(event) {
    openView(event.currentTarget.getAttribute("data-view"));
}

function onMiniCart() {
    openView("cart");
}

function onCategoryFilterClick(event) {
    const button = event.target.closest("[data-cat]");

    if (button === null) {
        return;
    }

    setCatalogFilters({ category: button.getAttribute("data-cat") });
    drawCategoryFilters(getCategoryFiltersView());
    drawCatalog(getCatalogView());
}

function onCatalogClick(event) {
    const card = event.target.closest("[data-action='select']");

    if (card === null) {
        return;
    }

    const productId = readIdAttribute(card, "data-product-id");

    if (productId === null) {
        return;
    }

    const result = selectProduct(productId);
    setMessage("#details-message", result.message);

    if (result.ok) {
        setInput("#details-id", String(productId));
    }

    drawDetails(getDetailsView());
}

function onCartClick(event) {
    const button = event.target.closest("[data-action]");

    if (button === null) {
        return;
    }

    const productId = readIdAttribute(button, "data-product-id");

    if (productId === null) {
        return;
    }

    const action = button.getAttribute("data-action");

    if (action === "minus") {
        changeQuantity(productId, -1);
    } else if (action === "plus") {
        changeQuantity(productId, 1);
    } else if (action === "remove") {
        removePosition(productId);
    } else {
        return;
    }

    showStorageError(getStorageError());
    setMessage("#cart-message", "");
    renderCartView();
}

function onHistoryClick(event) {
    const button = event.target.closest("[data-action='pay']");

    if (button === null) {
        return;
    }

    const orderId = readIdAttribute(button, "data-order-id");

    if (orderId === null) {
        return;
    }

    const result = payOrder(orderId);
    showStorageError(getStorageError());

    if (!result.ok) {
        showHistoryMessage(result.message);
        return;
    }

    showHistoryMessage(result.message);
    renderBankView();
    renderHistoryView();
    renderAccountView();
    refreshAdminViews();
}

function onApplyFilters() {
    const result = applyFilters({
        searchText: readInput("#search"),
        minText: readInput("#price-min"),
        maxText: readInput("#price-max")
    });

    if (!result.ok) {
        setMessage("#filter-message", result.message);
        return;
    }

    setMessage("#filter-message", "");
    drawCatalog(getCatalogView());
}

function onResetFilters() {
    resetFilters();
    resetFilterInputs();
    setSortButtons("none");
    setMessage("#filter-message", "");
    drawCategoryFilters(getCategoryFiltersView());
    drawCatalog(getCatalogView());
}

function onSortUp() {
    setSort("up");
    setSortButtons("up");
    drawCatalog(getCatalogView());
}

function onSortDown() {
    setSort("down");
    setSortButtons("down");
    drawCatalog(getCatalogView());
}

function onShowId() {
    const text = readInput("#details-id");
    const isEmpty = text.trim() === "";
    const productId = parseIntegerText(text);

    if (isEmpty || productId === null) {
        setMessage("#details-message", isEmpty ? "Введите ID товара." : "ID должен быть целым числом, например 7.");
        clearSelection();
        drawDetails(getDetailsView());
        return;
    }

    const result = selectProduct(productId);
    setMessage("#details-message", result.message);

    if (result.ok) {
        setInput("#details-id", String(productId));
    }

    drawDetails(getDetailsView());
}

function onAddToCart() {
    const selectedId = getSelectedId();

    if (selectedId === null) {
        setMessage("#details-message", "Сначала выберите товар.");
        return;
    }

    const product = findProduct(selectedId);

    if (product === null) {
        setMessage("#details-message", "Товар не найден в каталоге.");
        return;
    }

    if (product.isArchived) {
        setMessage("#details-message", "Товар в архиве и недоступен для покупки.");
        return;
    }

    if (!addPosition(selectedId)) {
        setMessage("#details-message", "Товар не найден в каталоге.");
        return;
    }

    showStorageError(getStorageError());
    setMessage("#details-message", "");
    renderCartView();
}

function onClearCart() {
    clearCart();
    showStorageError(getStorageError());
    setMessage("#cart-message", "");
    renderCartView();
}

function onRegisterSubmit(event) {
    event.preventDefault();

    const result = register({
        name: readInput("#register-name"),
        email: readInput("#register-email"),
        emailValid: registerEmailInput !== null && registerEmailInput.checkValidity()
    });

    if (!result.ok) {
        if (result.storageFailed) {
            showStorageError(getStorageError());
        }
        setMessage("#register-message", result.message);
        return;
    }

    resetForm("#register-form");
    setMessage("#register-message", "");
    setMessage("#login-message", "");
    showStorageError(getStorageError());
    renderAccountView();
    renderHistoryView();
    openView("account");
}

function onLoginSubmit(event) {
    event.preventDefault();

    const result = login(readInput("#login-email"));

    if (!result.ok) {
        setMessage("#login-message", result.message);
        return;
    }

    resetForm("#login-form");
    setMessage("#login-message", "");
    setMessage("#register-message", "");
    showStorageError(getStorageError());
    renderAccountView();
    renderHistoryView();
    openView("account");
}

function onLogoutClick() {
    logout();
    setMessage("#register-message", "");
    setMessage("#login-message", "");
    setMessage("#checkout-message", "");
    renderAccountView();
    renderHistoryView();
    openView("account");
}

function onAccountHistory() {
    openView("history");
}

function onAccountBank() {
    openView("bank");
}

function onCheckoutOpen() {
    const result = prepareCheckout();

    if (!result.ok) {
        setMessage("#cart-message", result.message);
        openView(result.view);
        return;
    }

    setMessage("#cart-message", "");
    setMessage("#checkout-message", "");
    resetForm("#checkout-form");
    setInput("#checkout-name", getProfile().name);
    setInput("#checkout-address", "");
    renderCheckoutView();
    openView("checkout");
}

function onBackToCart() {
    openView("cart");
}

function onCheckoutSubmit(event) {
    event.preventDefault();

    const result = createOrder({
        name: readInput("#checkout-name"),
        address: readInput("#checkout-address"),
        paymentMethod: getCheckedPayment()
    });

    showStorageError(getStorageError());

    if (!result.ok) {
        setMessage("#checkout-message", result.message);
        return;
    }

    renderCartView();
    renderCheckoutView();
    renderAccountView();
    renderHistoryView();
    refreshAdminViews();
    openView("history");
    showHistoryMessage(result.flash);
    resetForm("#checkout-form");
    setMessage("#checkout-message", "");
}

function onBankTopUpSubmit(event) {
    event.preventDefault();
    setMessage("#topup-message", "");

    const result = topUpDebit(readInput("#topup-amount"));
    showStorageError(getStorageError());

    if (!result.ok) {
        setMessage("#topup-message", result.message);
        return;
    }

    setInput("#topup-amount", "");
    renderBankView();
}

function onCreditTransferSubmit(event) {
    event.preventDefault();
    setMessage("#credit-transfer-message", "");

    const result = transferCreditToDebit(readInput("#credit-transfer-amount"));
    showStorageError(getStorageError());

    if (!result.ok) {
        setMessage("#credit-transfer-message", result.message);
        return;
    }

    setInput("#credit-transfer-amount", "");
    renderBankView();
}

function onRepaySubmit(event) {
    event.preventDefault();
    setMessage("#repay-message", "");

    const result = repayDebitToCredit(readInput("#repay-amount"));
    showStorageError(getStorageError());

    if (!result.ok) {
        setMessage("#repay-message", result.message);
        return;
    }

    setInput("#repay-amount", "");
    renderBankView();
}

function onBankLoginClick() {
    openView("account");
}

function onAdminEnter() {
    const result = enterAdminMode();

    if (!result.ok) {
        setMessage("#login-message", result.message);
        openView("account");
        return;
    }

    openView("admin");
}

function onAdminExit() {
    resetAdminMode();
    openView("account");
}

function onAdminLockButton() {
    openView("account");
}

function onAdminTabClick(event) {
    if (!canUseAdmin()) {
        renderAdminView();
        return;
    }

    setActiveAdminTab(event.currentTarget.getAttribute("data-admin-tab"));
    renderAdminView();
}

function onProductFormSubmit(event) {
    event.preventDefault();

    const result = submitProductForm({
        nameRaw: readInput("#product-name"),
        priceRaw: readInput("#product-price"),
        category: getProductCategoryValue()
    });

    if (!result.ok) {
        showAdminMessage("#products-message", result.message, false);
        return;
    }

    if (result.changed) {
        refreshAfterCatalogChange();
    }

    if (result.resetForm) {
        resetProductForm();
    }

    showAdminMessage("#products-message", result.message, true);
}

function onProductEditById() {
    if (!canUseAdmin()) {
        showAdminMessage("#products-message", "Режим администратора недоступен.", false);
        return;
    }

    const raw = readInput("#product-edit-id").trim();

    if (!isDigitsOnly(raw)) {
        showAdminMessage("#products-message", "ID должен быть целым положительным числом, например 2.", false);
        return;
    }

    const productId = parsePositiveIdText(raw);

    if (productId === null) {
        showAdminMessage("#products-message", "ID должен быть положительным безопасным целым числом.", false);
        return;
    }

    applyProductEdit(productId);
}

function onProductNew() {
    if (!canUseAdmin()) {
        showAdminMessage("#products-message", "Режим администратора недоступен.", false);
        return;
    }

    setEditingProductId(null);
    resetProductForm();
    showAdminMessage("#products-message", "", true);
}

function onProductsTableClick(event) {
    const button = event.target.closest("[data-action]");

    if (button === null) {
        return;
    }

    const productId = readIdAttribute(button, "data-product-id");

    if (productId === null) {
        return;
    }

    const action = button.getAttribute("data-action");

    if (action === "edit") {
        applyProductEdit(productId);
        return;
    }

    if (action === "archive") {
        const result = toggleProductArchive(productId);

        if (!result.ok) {
            showAdminMessage("#products-message", result.message, false);
            return;
        }

        if (result.changed) {
            refreshAfterCatalogChange();
        }

        showAdminMessage("#products-message", result.message, true);
        return;
    }

    if (action === "delete") {
        const wasEditing = getEditingProductId() === productId;
        const result = deleteProduct(productId, confirmAction);

        if (!result.ok) {
            showAdminMessage("#products-message", result.message, false);
            return;
        }

        if (result.changed) {
            refreshAfterCatalogChange();

            if (wasEditing) {
                resetProductForm();
            }
        }

        showAdminMessage("#products-message", result.message, true);
    }
}

function onCategoryAddSubmit(event) {
    event.preventDefault();

    const result = addCategory(readInput("#category-new-name"));

    if (!result.ok) {
        showAdminMessage("#categories-message", result.message, false);
        return;
    }

    if (result.changed) {
        setInput("#category-new-name", "");
        refreshAfterCatalogChange();
    }

    showAdminMessage("#categories-message", result.message, true);
}

function onCategoriesListClick(event) {
    const button = event.target.closest("[data-action]");

    if (button === null) {
        return;
    }

    const action = button.getAttribute("data-action");
    const category = button.getAttribute("data-category");

    if (category === null) {
        return;
    }

    let result = null;

    if (action === "rename") {
        const row = button.closest(".category-row");
        const input = row === null ? null : row.querySelector(".category-name-input");
        const newName = input === null ? "" : input.value;
        result = renameCategory(category, newName);
    } else if (action === "delete") {
        result = deleteCategory(category);
    } else {
        return;
    }

    if (!result.ok) {
        showAdminMessage("#categories-message", result.message, false);
        return;
    }

    if (result.changed) {
        refreshAfterCatalogChange();
    }

    showAdminMessage("#categories-message", result.message, true);
}

function onOrderFiltersChange() {
    renderAdminOrders();
}

function onAdminOrdersClick(event) {
    const button = event.target.closest("[data-action='stage']");

    if (button === null) {
        return;
    }

    const orderId = readIdAttribute(button, "data-order-id");
    const nextStatus = button.getAttribute("data-next-status");

    if (orderId === null || nextStatus === null) {
        return;
    }

    const result = changeOrderStage(orderId, nextStatus);

    if (!result.ok) {
        showAdminMessage("#orders-message", result.message, false);
        return;
    }

    renderAdminOrders();
    drawAnalytics(buildAnalytics());
    showAdminMessage("#orders-message", result.message, true);
}

function attachHandlers() {
    for (let i = 0; i < navButtons.length; i++) {
        navButtons[i].addEventListener("click", onNavClick);
    }

    if (miniCartButton !== null) {
        miniCartButton.addEventListener("click", onMiniCart);
    }

    if (applyButton !== null) {
        applyButton.addEventListener("click", onApplyFilters);
    }

    if (resetButton !== null) {
        resetButton.addEventListener("click", onResetFilters);
    }

    if (sortUpButton !== null) {
        sortUpButton.addEventListener("click", onSortUp);
    }

    if (sortDownButton !== null) {
        sortDownButton.addEventListener("click", onSortDown);
    }

    if (showIdButton !== null) {
        showIdButton.addEventListener("click", onShowId);
    }

    if (addToCartButton !== null) {
        addToCartButton.addEventListener("click", onAddToCart);
    }

    if (clearCartButton !== null) {
        clearCartButton.addEventListener("click", onClearCart);
    }

    if (registerForm !== null) {
        registerForm.addEventListener("submit", onRegisterSubmit);
    }

    if (loginForm !== null) {
        loginForm.addEventListener("submit", onLoginSubmit);
    }

    if (logoutButton !== null) {
        logoutButton.addEventListener("click", onLogoutClick);
    }

    if (accountHistoryButton !== null) {
        accountHistoryButton.addEventListener("click", onAccountHistory);
    }

    if (accountBankButton !== null) {
        accountBankButton.addEventListener("click", onAccountBank);
    }

    if (checkoutButton !== null) {
        checkoutButton.addEventListener("click", onCheckoutOpen);
    }

    if (backToCartButton !== null) {
        backToCartButton.addEventListener("click", onBackToCart);
    }

    if (checkoutForm !== null) {
        checkoutForm.addEventListener("submit", onCheckoutSubmit);
    }

    if (topUpForm !== null) {
        topUpForm.addEventListener("submit", onBankTopUpSubmit);
    }

    if (creditTransferForm !== null) {
        creditTransferForm.addEventListener("submit", onCreditTransferSubmit);
    }

    if (repayForm !== null) {
        repayForm.addEventListener("submit", onRepaySubmit);
    }

    if (bankLoginButton !== null) {
        bankLoginButton.addEventListener("click", onBankLoginClick);
    }

    if (adminEnterButton !== null) {
        adminEnterButton.addEventListener("click", onAdminEnter);
    }

    if (adminExitButton !== null) {
        adminExitButton.addEventListener("click", onAdminExit);
    }

    if (adminLockButton !== null) {
        adminLockButton.addEventListener("click", onAdminLockButton);
    }

    for (let i = 0; i < adminTabs.length; i++) {
        adminTabs[i].addEventListener("click", onAdminTabClick);
    }

    if (productForm !== null) {
        productForm.addEventListener("submit", onProductFormSubmit);
    }

    if (productEditByIdButton !== null) {
        productEditByIdButton.addEventListener("click", onProductEditById);
    }

    if (productNewButton !== null) {
        productNewButton.addEventListener("click", onProductNew);
    }

    if (categoryAddForm !== null) {
        categoryAddForm.addEventListener("submit", onCategoryAddSubmit);
    }

    if (ordersFilterPayment !== null) {
        ordersFilterPayment.addEventListener("change", onOrderFiltersChange);
    }

    if (ordersFilterStage !== null) {
        ordersFilterStage.addEventListener("change", onOrderFiltersChange);
    }

    if (categoryFiltersBox !== null) {
        categoryFiltersBox.addEventListener("click", onCategoryFilterClick);
    }

    if (catalogBox !== null) {
        catalogBox.addEventListener("click", onCatalogClick);
    }

    if (cartBox !== null) {
        cartBox.addEventListener("click", onCartClick);
    }

    if (historyBox !== null) {
        historyBox.addEventListener("click", onHistoryClick);
    }

    if (productsBody !== null) {
        productsBody.addEventListener("click", onProductsTableClick);
    }

    if (categoriesList !== null) {
        categoriesList.addEventListener("click", onCategoriesListClick);
    }

    if (adminOrdersList !== null) {
        adminOrdersList.addEventListener("click", onAdminOrdersClick);
    }
}

function init() {
    loadCatalog();

    if (getCatalogError() !== "") {
        setStorageError(getCatalogError());
    }

    loadOrderAdmin();
    loadCart();
    loadProfile();
    loadOrders();

    if (getOrdersError() !== "") {
        setStorageError(getOrdersError());
    }

    loadBank();
    attachHandlers();
    showStorageError(getStorageError());
    openView("catalog");
    renderCartView();
    renderAccountView();
    renderHistoryView();
}

init();
