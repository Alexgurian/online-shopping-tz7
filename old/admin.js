let isAdmin = false;
let editingProductId = null;
let activeAdminTab = "products";

const adminLock = document.querySelector("#admin-lock");
const adminLockMessage = document.querySelector("#admin-lock-message");
const adminLockButton = document.querySelector("#admin-lock-button");
const adminApp = document.querySelector("#admin-app");
const adminExitButton = document.querySelector("#admin-exit");
const adminEnterButton = document.querySelector("#admin-enter");
const adminTabs = document.querySelectorAll(".admin-tab");

const adminSections = {
    products: document.querySelector("#admin-section-products"),
    categories: document.querySelector("#admin-section-categories"),
    orders: document.querySelector("#admin-section-orders"),
    analytics: document.querySelector("#admin-section-analytics")
};

const productsSummary = document.querySelector("#products-summary");
const productsMessage = document.querySelector("#products-message");
const productsTableWrap = document.querySelector("#products-table-wrap");
const productsBody = document.querySelector("#products-body");

const productForm = document.querySelector("#product-form");
const productFormTitle = document.querySelector("#product-form-title");
const productEditingId = document.querySelector("#product-editing-id");
const productEditIdInput = document.querySelector("#product-edit-id");
const productEditByIdButton = document.querySelector("#product-edit-by-id");
const productNewButton = document.querySelector("#product-new");
const productNameInput = document.querySelector("#product-name");
const productCategorySelect = document.querySelector("#product-category");
const productPriceInput = document.querySelector("#product-price");

const categoryAddForm = document.querySelector("#category-add-form");
const categoryNewInput = document.querySelector("#category-new-name");
const categoriesMessage = document.querySelector("#categories-message");
const categoriesList = document.querySelector("#categories-list");

const ordersFilterPayment = document.querySelector("#orders-filter-payment");
const ordersFilterStage = document.querySelector("#orders-filter-stage");
const ordersMessage = document.querySelector("#orders-message");
const adminOrdersList = document.querySelector("#admin-orders-list");

const analyticsMessage = document.querySelector("#analytics-message");
const analyticsContent = document.querySelector("#analytics-content");
const analyticsActive = document.querySelector("#analytics-active");
const analyticsArchived = document.querySelector("#analytics-archived");
const analyticsTotalOrders = document.querySelector("#analytics-total-orders");
const analyticsPaid = document.querySelector("#analytics-paid");
const analyticsUnpaid = document.querySelector("#analytics-unpaid");
const analyticsSales = document.querySelector("#analytics-sales");
const analyticsAverage = document.querySelector("#analytics-average");
const analyticsUnits = document.querySelector("#analytics-units");
const analyticsTop = document.querySelector("#analytics-top");

function canUseAdmin() {
    return isLoggedIn === true && profile !== null && isAdmin === true;
}

function setAdminMessage(node, text, isSuccess) {
    if (node === null) {
        return;
    }

    node.className = isSuccess ? "message success" : "message";
    node.textContent = text;
}

function resetAdminMode() {
    isAdmin = false;
    editingProductId = null;

    if (adminApp !== null) {
        adminApp.hidden = true;
    }

    if (adminLock !== null) {
        adminLock.hidden = false;
    }
}

function enterAdminMode() {
    if (!isLoggedIn || profile === null) {
        isAdmin = false;
        setNodeMessage(loginMessage, "Режим администратора доступен только после учебного входа.");
        showView("account");
        return false;
    }

    isAdmin = true;
    activeAdminTab = "products";
    showView("admin");
    return true;
}

function drawAdminTab() {
    for (let i = 0; i < adminTabs.length; i++) {
        const tab = adminTabs[i];
        const name = tab.getAttribute("data-admin-tab");

        if (name === activeAdminTab) {
            tab.classList.add("active");
        } else {
            tab.classList.remove("active");
        }
    }

    for (let key in adminSections) {
        if (Object.prototype.hasOwnProperty.call(adminSections, key) && adminSections[key] !== null) {
            adminSections[key].hidden = key !== activeAdminTab;
        }
    }
}

function drawAdmin() {
    if (adminLock === null || adminApp === null) {
        return;
    }

    const allowed = canUseAdmin();
    adminLock.hidden = allowed;
    adminApp.hidden = !allowed;

    if (!allowed) {
        if (!isLoggedIn || profile === null) {
            adminLockMessage.textContent = "Режим администратора доступен только после учебного входа. Гостю административные действия запрещены.";
        } else {
            adminLockMessage.textContent = "Режим администратора выключен. Откройте «Личный кабинет» и нажмите «Режим администратора».";
        }
        return;
    }

    drawAdminTab();
    updateProductCategorySelect();
    drawAdminProducts();
    drawAdminCategories();
    drawAdminOrders();
    drawAnalytics();
}

function refreshAdminViews() {
    if (!canUseAdmin()) {
        return;
    }

    updateProductCategorySelect();
    drawAdminProducts();
    drawAdminCategories();
    drawAdminOrders();
    drawAnalytics();
}

function refreshAfterCatalogChange() {
    refreshBuyerViews();
    refreshAdminViews();
}

function cartHasProduct(productId) {
    for (let i = 0; i < cart.length; i++) {
        if (cart[i].productId === productId) {
            return true;
        }
    }

    return false;
}

function orderNumbersWithProduct(productId) {
    if (ordersError !== "") {
        return null;
    }

    const result = [];

    for (let i = 0; i < orders.length; i++) {
        const order = orders[i];

        for (let j = 0; j < order.items.length; j++) {
            if (order.items[j].productId === productId) {
                if (result.indexOf(order.id) === -1) {
                    result.push(order.id);
                }
                break;
            }
        }
    }

    return result;
}

function findAdminOrder(orderId) {
    for (let i = 0; i < orders.length; i++) {
        if (orders[i].id === orderId) {
            return orders[i];
        }
    }

    return null;
}

function makeProductRow(product) {
    const row = document.createElement("tr");
    row.setAttribute("data-product-id", String(product.id));

    const idCell = document.createElement("td");
    idCell.textContent = String(product.id);
    row.appendChild(idCell);

    const nameCell = document.createElement("td");
    nameCell.textContent = product.name;
    row.appendChild(nameCell);

    const categoryCell = document.createElement("td");
    categoryCell.textContent = product.category;
    row.appendChild(categoryCell);

    const priceCell = document.createElement("td");
    priceCell.className = "admin-price-cell";
    priceCell.textContent = priceText(product.price);
    row.appendChild(priceCell);

    const stateCell = document.createElement("td");
    stateCell.appendChild(el("span",
        product.isArchived ? "state-badge archived" : "state-badge active",
        product.isArchived ? "В архиве" : "Активен"));
    row.appendChild(stateCell);

    const actionsCell = document.createElement("td");
    const actions = document.createElement("div");
    actions.className = "admin-row-actions";

    const editButton = el("button", "small-button", "Изменить");
    editButton.type = "button";
    editButton.addEventListener("click", function () {
        selectProductForEdit(product.id);
    });
    actions.appendChild(editButton);

    const archiveButton = el("button", "small-button", product.isArchived ? "Восстановить" : "В архив");
    archiveButton.type = "button";
    archiveButton.addEventListener("click", function () {
        toggleProductArchive(product.id);
    });
    actions.appendChild(archiveButton);

    const deleteButton = el("button", "small-button danger", "Удалить");
    deleteButton.type = "button";
    deleteButton.addEventListener("click", function () {
        deleteProduct(product.id);
    });
    actions.appendChild(deleteButton);

    actionsCell.appendChild(actions);
    row.appendChild(actionsCell);

    return row;
}

function drawAdminProducts() {
    if (productsBody === null) {
        return;
    }

    productsBody.textContent = "";

    if (catalogState === null || catalogError !== "") {
        productsTableWrap.hidden = true;
        productsSummary.textContent = "";
        setAdminMessage(productsMessage,
            catalogError !== "" ? catalogError : "Каталог не загружен: сохранённые данные недоступны.", false);
        return;
    }

    productsTableWrap.hidden = false;

    let activeCount = 0;
    let archivedCount = 0;

    for (let i = 0; i < catalogState.products.length; i++) {
        const product = catalogState.products[i];

        if (product.isArchived) {
            archivedCount++;
        } else {
            activeCount++;
        }

        productsBody.appendChild(makeProductRow(product));
    }

    productsSummary.textContent = "Всего товаров: " + catalogState.products.length +
        " • активных: " + activeCount + " • архивных: " + archivedCount +
        " • следующий ID: " + catalogState.nextProductId;
}

function updateProductCategorySelect() {
    if (productCategorySelect === null) {
        return;
    }

    const keepValue = productCategorySelect.value;
    productCategorySelect.textContent = "";

    if (catalogState === null || catalogError !== "") {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "Категории недоступны";
        productCategorySelect.appendChild(option);
        return;
    }

    const categories = catalogState.categories;

    if (categories.length === 0) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "Нет категорий — добавьте в разделе «Категории»";
        productCategorySelect.appendChild(option);
        return;
    }

    for (let i = 0; i < categories.length; i++) {
        const option = document.createElement("option");
        option.value = categories[i];
        option.textContent = categories[i];
        productCategorySelect.appendChild(option);
    }

    let desired = "";

    if (editingProductId !== null) {
        const editing = findProduct(editingProductId);
        if (editing !== null && categories.indexOf(editing.category) !== -1) {
            desired = editing.category;
        }
    }

    if (desired === "" && keepValue !== "" && categories.indexOf(keepValue) !== -1) {
        desired = keepValue;
    }

    if (desired === "") {
        desired = categories[0];
    }

    productCategorySelect.value = desired;
}

function resetProductForm(keepMessage) {
    editingProductId = null;

    if (productForm !== null) {
        productForm.reset();
    }

    productFormTitle.textContent = "Новый товар";
    productEditingId.textContent = catalogState !== null && catalogError === ""
        ? "ID назначится автоматически: " + catalogState.nextProductId
        : "ID назначится автоматически";
    updateProductCategorySelect();

    if (!keepMessage) {
        setAdminMessage(productsMessage, "", true);
    }
}

function selectProductForEdit(productId) {
    if (!canUseAdmin()) {
        setAdminMessage(productsMessage, "Режим администратора недоступен.", false);
        return false;
    }

    if (catalogState === null || catalogError !== "") {
        setAdminMessage(productsMessage,
            catalogError !== "" ? catalogError : "Каталог не загружен.", false);
        return false;
    }

    const product = findProduct(productId);

    if (product === null) {
        setAdminMessage(productsMessage,
            "Товар с ID " + productId + " не найден. Данные каталога не изменены.", false);
        return false;
    }

    editingProductId = productId;
    productFormTitle.textContent = "Изменение товара ID " + productId;
    productEditingId.textContent = "ID " + productId + " сохраняется при редактировании, вручную ID не меняется.";
    updateProductCategorySelect();
    productNameInput.value = product.name;
    productCategorySelect.value = product.category;
    productPriceInput.value = String(product.price);
    setAdminMessage(productsMessage, "Выбран товар ID " + productId + ". Измените поля и нажмите «Сохранить товар».", true);
    return true;
}

function readProductForm() {
    const name = productNameInput.value.trim();

    if (name.length < 2) {
        return { error: "Название после удаления пробелов должно содержать минимум 2 символа." };
    }

    const category = productCategorySelect.value;

    if (!categoryExists(category)) {
        return { error: "Выберите существующую категорию из списка." };
    }

    const priceRaw = productPriceInput.value.trim();

    if (priceRaw === "") {
        return { error: "Укажите цену целым положительным числом рублей." };
    }

    if (!/^\d+$/.test(priceRaw)) {
        return { error: "Цена должна быть целым положительным числом рублей: без дробей, минуса и букв." };
    }

    const price = Number(priceRaw);

    if (!Number.isSafeInteger(price) || price <= 0) {
        return { error: "Цена должна быть положительным безопасным целым числом рублей (0 и отрицательные не подходят)." };
    }

    return { name: name, category: category, price: price };
}

function submitProductForm(event) {
    event.preventDefault();

    if (!canUseAdmin()) {
        setAdminMessage(productsMessage, "Режим администратора недоступен.", false);
        return;
    }

    if (catalogState === null || catalogError !== "") {
        setAdminMessage(productsMessage,
            catalogError !== "" ? catalogError : "Каталог не загружен. Изменения невозможны.", false);
        return;
    }

    const input = readProductForm();

    if (input.error !== undefined) {
        setAdminMessage(productsMessage, input.error, false);
        return;
    }

    const nextState = copyCatalog(catalogState);

    if (editingProductId === null) {
        const newId = nextState.nextProductId;

        if (!Number.isSafeInteger(newId + 1)) {
            setAdminMessage(productsMessage, "Следующий ID вне безопасного диапазона чисел.", false);
            return;
        }

        nextState.products.push({
            id: newId,
            name: input.name,
            category: input.category,
            price: input.price,
            description: "",
            isArchived: false
        });
        nextState.nextProductId = newId + 1;

        const saveError = commitCatalog(nextState);

        if (saveError !== "") {
            setAdminMessage(productsMessage, saveError, false);
            return;
        }

        refreshAfterCatalogChange();
        resetProductForm(true);
        setAdminMessage(productsMessage,
            "Товар «" + input.name + "» добавлен с ID " + newId + ". Цена: " + priceText(input.price) + ".", true);
        return;
    }

    let index = -1;

    for (let i = 0; i < nextState.products.length; i++) {
        if (nextState.products[i].id === editingProductId) {
            index = i;
            break;
        }
    }

    if (index === -1) {
        setAdminMessage(productsMessage,
            "Товар с ID " + editingProductId + " не найден. Данные каталога не изменены.", false);
        return;
    }

    const oldPrice = nextState.products[index].price;
    nextState.products[index].name = input.name;
    nextState.products[index].category = input.category;
    nextState.products[index].price = input.price;

    const saveError = commitCatalog(nextState);

    if (saveError !== "") {
        setAdminMessage(productsMessage, saveError, false);
        return;
    }

    const savedId = editingProductId;
    refreshAfterCatalogChange();
    resetProductForm(true);

    let text = "Товар ID " + savedId + " сохранён.";

    if (oldPrice !== input.price) {
        text += " Цена изменена: " + priceText(oldPrice) + " → " + priceText(input.price) +
            ". Цена в корзине пересчитана по каталогу; старые заказы не изменены.";
    } else {
        text += " Старые заказы не изменены.";
    }

    setAdminMessage(productsMessage, text, true);
}

function toggleProductArchive(productId) {
    if (!canUseAdmin()) {
        setAdminMessage(productsMessage, "Режим администратора недоступен.", false);
        return;
    }

    if (catalogState === null || catalogError !== "") {
        setAdminMessage(productsMessage,
            catalogError !== "" ? catalogError : "Каталог не загружен.", false);
        return;
    }

    const nextState = copyCatalog(catalogState);
    let product = null;

    for (let i = 0; i < nextState.products.length; i++) {
        if (nextState.products[i].id === productId) {
            product = nextState.products[i];
            break;
        }
    }

    if (product === null) {
        setAdminMessage(productsMessage, "Товар с ID " + productId + " не найден.", false);
        return;
    }

    product.isArchived = !product.isArchived;

    const saveError = commitCatalog(nextState);

    if (saveError !== "") {
        setAdminMessage(productsMessage, saveError, false);
        return;
    }

    const inCart = cartHasProduct(productId);
    refreshAfterCatalogChange();

    if (product.isArchived) {
        let text = "Товар ID " + productId + " архивирован и скрыт из каталога покупателя.";

        if (inCart) {
            text += " Он остался в корзине и помечен как недоступный: удалите позицию или восстановите товар.";
        }

        text += " Старые заказы не изменены.";
        setAdminMessage(productsMessage, text, true);
    } else {
        let text = "Товар ID " + productId + " восстановлен и снова доступен для покупки.";

        if (inCart) {
            text += " Позиция в корзине снова доступна.";
        }

        setAdminMessage(productsMessage, text, true);
    }
}

function deleteProduct(productId) {
    if (!canUseAdmin()) {
        setAdminMessage(productsMessage, "Режим администратора недоступен.", false);
        return;
    }

    if (catalogState === null || catalogError !== "") {
        setAdminMessage(productsMessage,
            catalogError !== "" ? catalogError : "Каталог не загружен.", false);
        return;
    }

    const product = findProduct(productId);

    if (product === null) {
        setAdminMessage(productsMessage, "Товар с ID " + productId + " не найден.", false);
        return;
    }

    const orderNumbers = orderNumbersWithProduct(productId);

    if (orderNumbers === null) {
        setAdminMessage(productsMessage,
            "Нельзя проверить заказы: " + ordersError + " Удаление недоступно, данные не изменены.", false);
        return;
    }

    const inCart = cartHasProduct(productId);

    if (inCart || orderNumbers.length > 0) {
        const places = [];

        if (inCart) {
            places.push("в корзине");
        }

        if (orderNumbers.length > 0) {
            places.push("в заказах №" + orderNumbers.join(", "));
        }

        setAdminMessage(productsMessage,
            "Товар ID " + productId + " удалить окончательно нельзя: он встречается " + places.join(" и ") +
            " (учитываются все заказы, включая неоплаченные и архивные позиции). Можно архивировать товар.", false);
        return;
    }

    const confirmed = window.confirm(
        "Удалить товар «" + product.name + "» (ID " + productId + ") окончательно? Это действие нельзя отменить.");

    if (!confirmed) {
        setAdminMessage(productsMessage,
            "Удаление товара ID " + productId + " отменено. Данные не изменены.", true);
        return;
    }

    const nextState = copyCatalog(catalogState);

    for (let i = 0; i < nextState.products.length; i++) {
        if (nextState.products[i].id === productId) {
            nextState.products.splice(i, 1);
            break;
        }
    }

    const savedNextId = nextState.nextProductId;
    const saveError = commitCatalog(nextState);

    if (saveError !== "") {
        setAdminMessage(productsMessage, saveError, false);
        return;
    }

    const wasEditing = editingProductId === productId;
    refreshAfterCatalogChange();

    if (wasEditing) {
        resetProductForm(true);
    }

    setAdminMessage(productsMessage,
        "Товар ID " + productId + " удалён окончательно. Следующий свободный ID: " + savedNextId + " (не уменьшается).", true);
}

function countProductsInCategory(categoryName) {
    let count = 0;

    if (catalogState === null) {
        return 0;
    }

    for (let i = 0; i < catalogState.products.length; i++) {
        if (catalogState.products[i].category === categoryName) {
            count++;
        }
    }

    return count;
}

function findCategoryDuplicate(categories, name, skipIndex) {
    const key = name.trim().toLowerCase();

    for (let i = 0; i < categories.length; i++) {
        if (i === skipIndex) {
            continue;
        }

        if (categories[i].trim().toLowerCase() === key) {
            return i;
        }
    }

    return -1;
}

function drawAdminCategories() {
    if (categoriesList === null) {
        return;
    }

    categoriesList.textContent = "";

    if (catalogState === null || catalogError !== "") {
        setAdminMessage(categoriesMessage,
            catalogError !== "" ? catalogError : "Каталог не загружен: категории недоступны.", false);
        return;
    }

    if (catalogState.categories.length === 0) {
        categoriesList.appendChild(el("p", "empty", "Категорий пока нет"));
        return;
    }

    for (let i = 0; i < catalogState.categories.length; i++) {
        const category = catalogState.categories[i];
        const row = document.createElement("div");
        row.className = "category-row";

        const input = document.createElement("input");
        input.type = "text";
        input.className = "category-name-input";
        input.value = category;
        input.setAttribute("aria-label", "Название категории " + category);
        row.appendChild(input);

        row.appendChild(el("span", "category-count",
            "товаров: " + countProductsInCategory(category) + " (с архивными)"));

        const renameButton = el("button", "small-button", "Переименовать");
        renameButton.type = "button";
        renameButton.addEventListener("click", function () {
            renameCategory(category, input.value);
        });
        row.appendChild(renameButton);

        const deleteButton = el("button", "small-button danger", "Удалить");
        deleteButton.type = "button";
        deleteButton.addEventListener("click", function () {
            deleteCategory(category);
        });
        row.appendChild(deleteButton);

        categoriesList.appendChild(row);
    }
}

function addCategory(event) {
    event.preventDefault();

    if (!canUseAdmin()) {
        setAdminMessage(categoriesMessage, "Режим администратора недоступен.", false);
        return;
    }

    if (catalogState === null || catalogError !== "") {
        setAdminMessage(categoriesMessage,
            catalogError !== "" ? catalogError : "Каталог не загружен. Изменения невозможны.", false);
        return;
    }

    const name = categoryNewInput.value.trim();

    if (name.length < 2) {
        setAdminMessage(categoriesMessage, "Название категории после удаления пробелов должно содержать минимум 2 символа.", false);
        return;
    }

    if (findCategoryDuplicate(catalogState.categories, name, -1) !== -1) {
        setAdminMessage(categoriesMessage,
            "Категория «" + name + "» уже существует. Дубли без учёта регистра и пробелов запрещены.", false);
        return;
    }

    const nextState = copyCatalog(catalogState);
    nextState.categories.push(name);

    const saveError = commitCatalog(nextState);

    if (saveError !== "") {
        setAdminMessage(categoriesMessage, saveError, false);
        return;
    }

    categoryNewInput.value = "";
    refreshAfterCatalogChange();
    setAdminMessage(categoriesMessage,
        "Категория «" + name + "» добавлена. Она доступна в форме товара и в фильтрах покупателя.", true);
}

function renameCategory(oldName, newNameRaw) {
    if (!canUseAdmin()) {
        setAdminMessage(categoriesMessage, "Режим администратора недоступен.", false);
        return;
    }

    if (catalogState === null || catalogError !== "") {
        setAdminMessage(categoriesMessage,
            catalogError !== "" ? catalogError : "Каталог не загружен.", false);
        return;
    }

    const index = catalogState.categories.indexOf(oldName);

    if (index === -1) {
        setAdminMessage(categoriesMessage, "Категория «" + oldName + "» не найдена. Данные не изменены.", false);
        return;
    }

    const newName = newNameRaw.trim();

    if (newName.length < 2) {
        setAdminMessage(categoriesMessage, "Название категории после удаления пробелов должно содержать минимум 2 символа.", false);
        return;
    }

    if (newName === oldName) {
        setAdminMessage(categoriesMessage, "Название категории не изменилось. Данные не изменены.", true);
        return;
    }

    if (findCategoryDuplicate(catalogState.categories, newName, index) !== -1) {
        setAdminMessage(categoriesMessage,
            "Категория «" + newName + "» уже существует. Дубли без учёта регистра запрещены.", false);
        return;
    }

    const nextState = copyCatalog(catalogState);
    nextState.categories[index] = newName;
    let changedProducts = 0;

    for (let i = 0; i < nextState.products.length; i++) {
        if (nextState.products[i].category === oldName) {
            nextState.products[i].category = newName;
            changedProducts++;
        }
    }

    const saveError = commitCatalog(nextState);

    if (saveError !== "") {
        setAdminMessage(categoriesMessage, saveError, false);
        return;
    }

    if (selectedCategory === oldName) {
        selectedCategory = newName;
    }

    refreshAfterCatalogChange();
    setAdminMessage(categoriesMessage,
        "Категория «" + oldName + "» переименована в «" + newName + "». Обновлено товаров: " +
        changedProducts + " (включая архивные). Старые заказы не изменены.", true);
}

function deleteCategory(categoryName) {
    if (!canUseAdmin()) {
        setAdminMessage(categoriesMessage, "Режим администратора недоступен.", false);
        return;
    }

    if (catalogState === null || catalogError !== "") {
        setAdminMessage(categoriesMessage,
            catalogError !== "" ? catalogError : "Каталог не загружен.", false);
        return;
    }

    const index = catalogState.categories.indexOf(categoryName);

    if (index === -1) {
        setAdminMessage(categoriesMessage, "Категория «" + categoryName + "» не найдена. Данные не изменены.", false);
        return;
    }

    const productCount = countProductsInCategory(categoryName);

    if (productCount > 0) {
        setAdminMessage(categoriesMessage,
            "Нельзя удалить категорию «" + categoryName + "»: в ней есть товары (" + productCount +
            ", включая архивные). Сначала перенесите или удалите товары.", false);
        return;
    }

    const nextState = copyCatalog(catalogState);
    nextState.categories.splice(index, 1);

    const saveError = commitCatalog(nextState);

    if (saveError !== "") {
        setAdminMessage(categoriesMessage, saveError, false);
        return;
    }

    if (selectedCategory === categoryName) {
        selectedCategory = "all";
    }

    refreshAfterCatalogChange();
    setAdminMessage(categoriesMessage,
        "Категория «" + categoryName + "» удалена. Фильтры покупателя и форма товара обновлены.", true);
}

function setOrdersNotice(text, isSuccess) {
    setAdminMessage(ordersMessage, text, isSuccess);
}

function makeStageButton(orderId, nextStatus, title) {
    const button = el("button", "order-stage-button", title);
    button.type = "button";
    button.addEventListener("click", function () {
        changeOrderStage(orderId, nextStatus);
    });
    return button;
}

function makeAdminOrderCard(order) {
    const paid = isOrderPaid(order.id);
    const stage = orderAdminError !== "" ? "" : getOrderStage(order.id);
    const card = document.createElement("article");
    card.className = "order-card admin-order-card";
    card.setAttribute("data-order-id", String(order.id));

    const head = document.createElement("div");
    head.className = "order-head";
    head.appendChild(el("strong", "order-number", "Заказ №" + order.id));
    head.appendChild(el("span", paid ? "order-status paid" : "order-status", paid ? "DEMO_PAID" : "DEMO_CREATED"));

    if (stage !== "") {
        head.appendChild(el("span", "stage-badge stage-" + stage.toLowerCase(), stage));
    } else {
        head.appendChild(el("span", "stage-badge stage-error", "стадия: ошибка данных"));
    }

    card.appendChild(head);

    card.appendChild(el("p", "order-meta",
        formatOrderDate(order.createdAt) + " • Покупатель: " + order.userEmail +
        " • Способ оплаты: " + order.paymentMethod + " • " + (paid ? "оплачен" : "не оплачен")));

    const items = document.createElement("div");
    items.className = "order-items";

    for (let i = 0; i < order.items.length; i++) {
        const item = order.items[i];
        const row = document.createElement("div");
        row.className = "order-item";
        row.appendChild(el("span", "order-item-name",
            item.name + " (ID " + item.productId + ") × " + item.quantity + " по " + priceText(item.price)));
        row.appendChild(el("span", "order-item-sum", priceText(item.price * item.quantity)));
        items.appendChild(row);
    }

    card.appendChild(items);
    card.appendChild(el("p", "order-total", "Итого: " + priceText(order.total)));

    if (stage === "") {
        return card;
    }

    const actions = document.createElement("div");
    actions.className = "order-actions admin-order-actions";

    if (stage === "NEW") {
        if (paid) {
            actions.appendChild(makeStageButton(order.id, "PROCESSING", "В обработку (PROCESSING)"));
        } else {
            actions.appendChild(el("span", "order-stage-note",
                "Не оплачен: переход NEW → PROCESSING доступен только после оплаты."));
        }
    } else if (stage === "PROCESSING") {
        actions.appendChild(makeStageButton(order.id, "SHIPPED", "Отправить (SHIPPED)"));
    } else if (stage === "SHIPPED") {
        actions.appendChild(makeStageButton(order.id, "COMPLETED", "Завершить (COMPLETED)"));
    } else if (stage === "COMPLETED") {
        actions.appendChild(el("span", "order-stage-note", "Заказ завершён. Обратные переходы запрещены."));
    }

    card.appendChild(actions);
    return card;
}

function drawAdminOrders() {
    if (adminOrdersList === null) {
        return;
    }

    adminOrdersList.textContent = "";

    let errorText = "";

    if (ordersError !== "") {
        errorText += ordersError;
    }

    const bankUnavailable = bankError !== "" || bankState === null;

    if (bankUnavailable) {
        if (errorText !== "") {
            errorText += " ";
        }
        errorText += "Оплата недоступна: " + (bankError !== "" ? bankError : "данные банка не загружены.");
    }

    if (orderAdminError !== "") {
        if (errorText !== "") {
            errorText += " ";
        }
        errorText += orderAdminError;
    }

    ordersMessage.className = errorText !== "" ? "message" : "message";
    ordersMessage.textContent = errorText;

    if (ordersError !== "" || bankUnavailable) {
        adminOrdersList.appendChild(el("p", "empty", "Список заказов недоступен из-за ошибки данных"));
        return;
    }

    const paymentFilter = ordersFilterPayment.value;
    const stageFilter = ordersFilterStage.value;
    const sorted = [];

    for (let i = 0; i < orders.length; i++) {
        sorted.push(orders[i]);
    }

    sorted.sort(function (a, b) {
        return a.id - b.id;
    });

    let shown = 0;

    for (let i = 0; i < sorted.length; i++) {
        const order = sorted[i];
        const paid = isOrderPaid(order.id);

        if (paymentFilter === "paid" && !paid) {
            continue;
        }

        if (paymentFilter === "unpaid" && paid) {
            continue;
        }

        if (stageFilter !== "all") {
            if (orderAdminError !== "" || getOrderStage(order.id) !== stageFilter) {
                continue;
            }
        }

        adminOrdersList.appendChild(makeAdminOrderCard(order));
        shown++;
    }

    if (shown === 0) {
        adminOrdersList.appendChild(el("p", "empty", "Заказов не найдено"));
    }
}

function changeOrderStage(orderId, nextStatus) {
    if (!canUseAdmin()) {
        setOrdersNotice("Режим администратора недоступен.", false);
        return false;
    }

    if (ordersError !== "") {
        setOrdersNotice(ordersError, false);
        return false;
    }

    if (bankError !== "" || bankState === null) {
        setOrdersNotice("Оплата недоступна: " + (bankError !== "" ? bankError : "данные банка не загружены."), false);
        return false;
    }

    if (orderAdminError !== "") {
        setOrdersNotice(orderAdminError + " Изменение стадии недоступно.", false);
        return false;
    }

    const order = findAdminOrder(orderId);

    if (order === null) {
        setOrdersNotice("Заказ №" + orderId + " не найден.", false);
        return false;
    }

    if (FULFILLMENT_STATUSES.indexOf(nextStatus) === -1) {
        setOrdersNotice("Неизвестная стадия: " + nextStatus + ".", false);
        return false;
    }

    const current = getOrderStage(orderId);

    if (current === nextStatus) {
        setOrdersNotice("Заказ №" + orderId + " уже в стадии " + current + ".", false);
        return false;
    }

    let allowedNext = "";

    if (current === "NEW") {
        allowedNext = "PROCESSING";
    } else if (current === "PROCESSING") {
        allowedNext = "SHIPPED";
    } else if (current === "SHIPPED") {
        allowedNext = "COMPLETED";
    }

    if (allowedNext === "") {
        setOrdersNotice("Заказ №" + orderId + " уже завершён (COMPLETED). Обратные переходы запрещены.", false);
        return false;
    }

    if (nextStatus !== allowedNext) {
        setOrdersNotice("Переход " + current + " → " + nextStatus + " запрещён. Для заказа №" + orderId +
            " допустим только " + current + " → " + allowedNext + "; обратные переходы запрещены.", false);
        return false;
    }

    if (current === "NEW" && nextStatus === "PROCESSING" && !isOrderPaid(orderId)) {
        setOrdersNotice("Заказ №" + orderId +
            " не оплачен (DEMO_CREATED). Переход NEW → PROCESSING разрешён только после оплаты в банке.", false);
        return false;
    }

    const nextList = copyOrderAdminList();
    let found = false;

    for (let i = 0; i < nextList.length; i++) {
        if (nextList[i].orderId === orderId) {
            nextList[i].fulfillmentStatus = nextStatus;
            found = true;
            break;
        }
    }

    if (!found) {
        nextList.push({ orderId: orderId, fulfillmentStatus: nextStatus });
    }

    const saveError = commitOrderAdmin(nextList);

    if (saveError !== "") {
        setOrdersNotice(saveError, false);
        return false;
    }

    drawAdminOrders();
    drawAnalytics();
    setOrdersNotice("Заказ №" + orderId + ": стадия " + current + " → " + nextStatus +
        ". Оплата, банк и суммы заказа не изменены.", true);
    return true;
}

function makeTopProductRow(place, product) {
    const row = document.createElement("div");
    row.className = "analytics-top-row";
    row.appendChild(el("span", "analytics-top-place", String(place)));
    row.appendChild(el("span", "analytics-top-id", "ID " + product.productId));
    row.appendChild(el("span", "analytics-top-name", product.name));
    row.appendChild(el("span", "analytics-top-qty", product.quantity + " шт."));
    return row;
}

function drawAnalytics() {
    if (analyticsMessage === null || analyticsContent === null) {
        return;
    }

    const result = buildAnalytics();

    if (result.error !== "") {
        analyticsMessage.className = "message";
        analyticsMessage.textContent = result.error;
        analyticsMessage.hidden = false;
        analyticsContent.hidden = true;
        return;
    }

    analyticsMessage.hidden = true;
    analyticsMessage.textContent = "";
    analyticsContent.hidden = false;

    const data = result.data;
    analyticsActive.textContent = String(data.activeProducts);
    analyticsArchived.textContent = String(data.archivedProducts);
    analyticsTotalOrders.textContent = String(data.totalOrders);
    analyticsPaid.textContent = String(data.paidOrders);
    analyticsUnpaid.textContent = String(data.unpaidOrders);
    analyticsSales.textContent = priceText(data.salesSum);
    analyticsAverage.textContent = formatAverage(data.averageOrder);
    analyticsUnits.textContent = String(data.soldUnits);

    analyticsTop.textContent = "";

    if (data.top.length === 0) {
        analyticsTop.appendChild(el("p", "empty", "Продаж пока нет"));
        return;
    }

    for (let i = 0; i < data.top.length; i++) {
        analyticsTop.appendChild(makeTopProductRow(i + 1, data.top[i]));
    }
}

if (adminEnterButton !== null) {
    adminEnterButton.addEventListener("click", enterAdminMode);
}

if (adminExitButton !== null) {
    adminExitButton.addEventListener("click", function () {
        resetAdminMode();
        showView("account");
    });
}

if (adminLockButton !== null) {
    adminLockButton.addEventListener("click", function () {
        showView("account");
    });
}

for (let i = 0; i < adminTabs.length; i++) {
    adminTabs[i].addEventListener("click", function () {
        if (!canUseAdmin()) {
            drawAdmin();
            return;
        }
        activeAdminTab = this.getAttribute("data-admin-tab");
        drawAdminTab();
        drawAdmin();
    });
}

if (productForm !== null) {
    productForm.addEventListener("submit", submitProductForm);
}

if (productEditByIdButton !== null) {
    productEditByIdButton.addEventListener("click", function () {
        if (!canUseAdmin()) {
            setAdminMessage(productsMessage, "Режим администратора недоступен.", false);
            return;
        }

        const raw = productEditIdInput.value.trim();

        if (raw === "" || !/^\d+$/.test(raw)) {
            setAdminMessage(productsMessage, "ID должен быть целым положительным числом, например 2.", false);
            return;
        }

        const productId = Number(raw);

        if (!Number.isSafeInteger(productId) || productId < 1) {
            setAdminMessage(productsMessage, "ID должен быть положительным безопасным целым числом.", false);
            return;
        }

        selectProductForEdit(productId);
    });
}

if (productNewButton !== null) {
    productNewButton.addEventListener("click", function () {
        if (!canUseAdmin()) {
            setAdminMessage(productsMessage, "Режим администратора недоступен.", false);
            return;
        }
        resetProductForm(false);
    });
}

if (categoryAddForm !== null) {
    categoryAddForm.addEventListener("submit", addCategory);
}

if (ordersFilterPayment !== null) {
    ordersFilterPayment.addEventListener("change", function () {
        drawAdminOrders();
    });
}

if (ordersFilterStage !== null) {
    ordersFilterStage.addEventListener("change", function () {
        drawAdminOrders();
    });
}
