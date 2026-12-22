const catalogBox = document.querySelector("#catalog");
const counter = document.querySelector("#count");
const categoryFilters = document.querySelector("#category-filters");

function el(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
}

function priceText(price) {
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

function ensureCategoryFilter() {
    if (selectedCategory === "all") {
        return;
    }

    if (catalogState === null || catalogState.categories.indexOf(selectedCategory) === -1) {
        selectedCategory = "all";
    }
}

function makeCategoryButton(category, title) {
    const button = el("button", selectedCategory === category ? "cat active" : "cat", title);
    button.type = "button";
    button.setAttribute("data-cat", category);
    button.addEventListener("click", function () {
        selectedCategory = category;
        drawCategoryFilters();
        drawList();
    });
    return button;
}

function drawCategoryFilters() {
    if (categoryFilters === null) {
        return;
    }

    ensureCategoryFilter();
    categoryFilters.textContent = "";
    categoryFilters.appendChild(makeCategoryButton("all", "Все товары"));

    if (catalogState === null || catalogError !== "") {
        return;
    }

    for (let i = 0; i < catalogState.categories.length; i++) {
        const category = catalogState.categories[i];
        categoryFilters.appendChild(makeCategoryButton(category, category));
    }
}

function getByCategory(category) {
    const active = getActiveProducts();
    const result = [];

    for (let i = 0; i < active.length; i++) {
        if (category === "all" || active[i].category === category) {
            result.push(active[i]);
        }
    }

    return result;
}

function filterBySearch(list, query) {
    if (query === "") {
        return list;
    }

    const result = [];
    const lowerQuery = query.toLowerCase();

    for (let i = 0; i < list.length; i++) {
        if (list[i].name.toLowerCase().includes(lowerQuery)) {
            result.push(list[i]);
        }
    }

    return result;
}

function filterByPrice(list, min, max) {
    const result = [];

    for (let i = 0; i < list.length; i++) {
        const price = list[i].price;
        const aboveMin = min === null || price >= min;
        const belowMax = max === null || price <= max;

        if (aboveMin && belowMax) {
            result.push(list[i]);
        }
    }

    return result;
}

function sortList(list, sort) {
    const copy = [];

    for (let i = 0; i < list.length; i++) {
        copy.push(list[i]);
    }

    if (sort === "none") {
        return copy;
    }

    copy.sort(function (a, b) {
        if (sort === "up") {
            return a.price - b.price;
        }
        return b.price - a.price;
    });

    return copy;
}

function getVisibleItems() {
    ensureCategoryFilter();
    let list = getByCategory(selectedCategory);
    list = filterBySearch(list, searchQuery);
    list = filterByPrice(list, minPrice, maxPrice);
    return sortList(list, selectedSort);
}

function makeCard(item) {
    const card = document.createElement("div");
    card.className = "card";

    const info = document.createElement("div");
    info.className = "card-info";
    info.appendChild(el("strong", "card-name", item.name));
    info.appendChild(el("span", "card-meta", item.category + " • ID " + item.id));
    card.appendChild(info);

    card.appendChild(el("span", "card-price", priceText(item.price)));

    const button = el("button", "small-button", "Подробнее");
    button.addEventListener("click", function () {
        selectProduct(item.id);
    });
    card.appendChild(button);

    return card;
}

function drawList() {
    if (catalogBox === null) {
        return;
    }

    if (catalogState === null || catalogError !== "") {
        catalogBox.textContent = "Каталог недоступен: " + (catalogError !== "" ? catalogError : "данные не загружены.");
        if (counter !== null) {
            counter.textContent = "Найдено: 0";
        }
        return;
    }

    const list = getVisibleItems();
    catalogBox.textContent = "";

    if (list.length === 0) {
        catalogBox.textContent = "Товары не найдены";
    } else {
        for (let i = 0; i < list.length; i++) {
            catalogBox.appendChild(makeCard(list[i]));
        }
    }

    if (counter !== null) {
        counter.textContent = "Найдено: " + list.length;
    }
}
