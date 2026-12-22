let selectedCategory = "all";
let selectedSort = "none";
let searchQuery = "";
let minPrice = null;
let maxPrice = null;
let selectedId = null;

const upButton = document.querySelector("#sort-up");
const downButton = document.querySelector("#sort-down");

const searchInput = document.querySelector("#search");
const priceMinInput = document.querySelector("#price-min");
const priceMaxInput = document.querySelector("#price-max");
const filterMessage = document.querySelector("#filter-message");

const detailsBox = document.querySelector("#details");
const detailsIdInput = document.querySelector("#details-id");
const detailsMessage = document.querySelector("#details-message");
const addButton = document.querySelector("#add-to-cart");

function setMessage(node, text) {
    if (node !== null) {
        node.textContent = text;
    }
}

const navButtons = document.querySelectorAll(".nav-button");

function showView(name) {
    const views = document.querySelectorAll(".view");
    const activeName = name === "checkout" ? "cart" : name;

    for (let i = 0; i < views.length; i++) {
        views[i].hidden = views[i].id !== "view-" + name;
    }

    for (let i = 0; i < navButtons.length; i++) {
        if (navButtons[i].getAttribute("data-view") === activeName) {
            navButtons[i].classList.add("active");
        } else {
            navButtons[i].classList.remove("active");
        }
    }

    if (name === "catalog") {
        drawCategoryFilters();
        drawList();
        drawDetails();
    }

    if (name === "cart") {
        drawCart();
    }

    if (name === "account") {
        drawAccount();
    }

    if (name === "bank") {
        drawBank();
    }

    if (name === "history") {
        drawHistory();
    }

    if (name === "checkout") {
        drawCheckout();
    }

    if (name === "admin") {
        drawAdmin();
    }

    window.scrollTo(0, 0);
}

function refreshBuyerViews() {
    if (selectedId !== null) {
        const product = findProduct(selectedId);

        if (product === null) {
            setMessage(detailsMessage, "Товар с ID " + selectedId + " больше не существует.");
            selectedId = null;
        } else if (product.isArchived) {
            setMessage(detailsMessage, "Товар с ID " + selectedId + " в архиве и недоступен для покупки.");
            selectedId = null;
        }
    }

    ensureCategoryFilter();
    drawCategoryFilters();
    drawList();
    drawDetails();
    drawCart();

    const checkoutView = document.querySelector("#view-checkout");

    if (checkoutView !== null && !checkoutView.hidden) {
        drawCheckout();
    }
}

function readPrice(text) {
    const value = text.trim();

    if (value === "") {
        return null;
    }

    return Number(value);
}

function priceIsValid(value) {
    if (value === null) {
        return true;
    }

    return Number.isFinite(value) && value >= 0;
}

function applyFilters() {
    const min = readPrice(priceMinInput.value);
    const max = readPrice(priceMaxInput.value);

    if (!priceIsValid(min) || !priceIsValid(max)) {
        setMessage(filterMessage, "Цена должна быть неотрицательным числом. Проверьте поля «от» и «до».");
        return;
    }

    if (min !== null && max !== null && min > max) {
        setMessage(filterMessage, "Минимальная цена больше максимальной.");
        return;
    }

    searchQuery = searchInput.value.trim();
    minPrice = min;
    maxPrice = max;

    setMessage(filterMessage, "");
    drawList();
}

function resetFilters() {
    searchInput.value = "";
    priceMinInput.value = "";
    priceMaxInput.value = "";

    searchQuery = "";
    minPrice = null;
    maxPrice = null;
    selectedCategory = "all";
    selectedSort = "none";

    upButton.classList.remove("active");
    downButton.classList.remove("active");

    setMessage(filterMessage, "");
    drawCategoryFilters();
    drawList();
}

function clearSelection() {
    selectedId = null;
    drawDetails();
}

function selectProduct(productId) {
    const product = findProduct(productId);

    if (product === null) {
        setMessage(detailsMessage, "Товар с ID " + productId + " не найден.");
        clearSelection();
        return;
    }

    if (product.isArchived) {
        setMessage(detailsMessage, "Товар с ID " + productId + " в архиве и недоступен для покупки.");
        clearSelection();
        return;
    }

    selectedId = productId;
    detailsIdInput.value = String(productId);
    setMessage(detailsMessage, "");
    drawDetails();
}

function drawDetails() {
    detailsBox.textContent = "";

    if (selectedId === null) {
        detailsBox.appendChild(el("p", "empty", "Товар не выбран"));
        return;
    }

    const product = findActiveProduct(selectedId);

    if (product === null) {
        detailsBox.appendChild(el("p", "empty", "Товар недоступен"));
        return;
    }

    const description = typeof product.description === "string" && product.description.trim() !== ""
        ? product.description
        : "Описание не указано";

    const rows = [
        ["Название", product.name],
        ["ID", String(product.id)],
        ["Категория", product.category],
        ["Цена", priceText(product.price)],
        ["Описание", description]
    ];

    for (let i = 0; i < rows.length; i++) {
        const row = document.createElement("div");
        row.className = "detail-row";
        row.appendChild(el("span", "detail-label", rows[i][0]));
        row.appendChild(el("span", "detail-value", rows[i][1]));
        detailsBox.appendChild(row);
    }
}

upButton.addEventListener("click", function () {
    selectedSort = "up";
    upButton.classList.add("active");
    downButton.classList.remove("active");
    drawList();
});

downButton.addEventListener("click", function () {
    selectedSort = "down";
    downButton.classList.add("active");
    upButton.classList.remove("active");
    drawList();
});

document.querySelector("#apply").addEventListener("click", applyFilters);
document.querySelector("#reset").addEventListener("click", resetFilters);

document.querySelector("#show-id").addEventListener("click", function () {
    const text = detailsIdInput.value.trim();

    if (text === "") {
        setMessage(detailsMessage, "Введите ID товара.");
        clearSelection();
        return;
    }

    const productId = Number(text);

    if (!Number.isInteger(productId)) {
        setMessage(detailsMessage, "ID должен быть целым числом, например 7.");
        clearSelection();
        return;
    }

    selectProduct(productId);
});

addButton.addEventListener("click", function () {
    if (selectedId === null) {
        setMessage(detailsMessage, "Сначала выберите товар.");
        return;
    }

    const product = findProduct(selectedId);

    if (product === null) {
        setMessage(detailsMessage, "Товар не найден в каталоге.");
        return;
    }

    if (product.isArchived) {
        setMessage(detailsMessage, "Товар в архиве и недоступен для покупки.");
        return;
    }

    if (!addPosition(selectedId)) {
        setMessage(detailsMessage, "Товар не найден в каталоге.");
        return;
    }

    setMessage(detailsMessage, "");
    drawCart();
});

document.querySelector("#clear-cart").addEventListener("click", function () {
    clearCart();
    setMessage(cartMessage, "");
    drawCart();
});

for (let i = 0; i < navButtons.length; i++) {
    navButtons[i].addEventListener("click", function () {
        showView(this.getAttribute("data-view"));
    });
}

document.querySelector("#mini-cart-button").addEventListener("click", function () {
    showView("cart");
});

loadCatalog();

if (catalogError !== "") {
    storageError = catalogError;
}

loadOrderAdmin();

const savedCart = loadCartFromStorage();

for (let i = 0; i < savedCart.length; i++) {
    cart.push(savedCart[i]);
}

initAccount();
drawCategoryFilters();
drawList();
drawCart();
drawDetails();
showView("catalog");
showStorageError();
