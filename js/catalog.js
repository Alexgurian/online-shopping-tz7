import * as store from "./store.js";
import { parseOptionalPrice, isValidPriceValue } from "./validators.js";

export function findProduct(productId) {
    const catalog = store.getCatalog();

    if (catalog === null) {
        return null;
    }

    for (let i = 0; i < catalog.products.length; i++) {
        if (catalog.products[i].id === productId) {
            return catalog.products[i];
        }
    }

    return null;
}

export function findActiveProduct(productId) {
    const product = findProduct(productId);

    if (product === null || product.isArchived) {
        return null;
    }

    return product;
}

export function getActiveProducts() {
    const result = [];
    const catalog = store.getCatalog();

    if (catalog === null) {
        return result;
    }

    for (let i = 0; i < catalog.products.length; i++) {
        if (!catalog.products[i].isArchived) {
            result.push(catalog.products[i]);
        }
    }

    return result;
}

export function categoryExists(name) {
    const catalog = store.getCatalog();

    if (catalog === null) {
        return false;
    }

    return catalog.categories.indexOf(name) !== -1;
}

export function countProductsInCategory(categoryName) {
    let count = 0;
    const catalog = store.getCatalog();

    if (catalog === null) {
        return 0;
    }

    for (let i = 0; i < catalog.products.length; i++) {
        if (catalog.products[i].category === categoryName) {
            count++;
        }
    }

    return count;
}

export function cartHasProduct(productId) {
    const cart = store.getCart();

    for (let i = 0; i < cart.length; i++) {
        if (cart[i].productId === productId) {
            return true;
        }
    }

    return false;
}

export function orderNumbersWithProduct(productId) {
    const error = store.getOrdersError();

    if (error !== "") {
        return { error: error, numbers: [] };
    }

    const orders = store.getOrders();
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

    return { error: error, numbers: result };
}

export function ensureCategoryFilter() {
    const filters = store.getCatalogFilters();

    if (filters.category === "all") {
        return;
    }

    const catalog = store.getCatalog();

    if (catalog === null || catalog.categories.indexOf(filters.category) === -1) {
        store.setCatalogFilters({ category: "all" });
    }
}

export function applyFilters(values) {
    const min = parseOptionalPrice(values.minText);
    const max = parseOptionalPrice(values.maxText);

    if (!isValidPriceValue(min) || !isValidPriceValue(max)) {
        return { ok: false, message: "Введите целую цену от нуля. Проверьте поля «от» и «до»." };
    }

    if (min !== null && max !== null && min > max) {
        return { ok: false, message: "Минимальная цена больше максимальной." };
    }

    store.setCatalogFilters({
        query: values.searchText.trim(),
        minPrice: min,
        maxPrice: max
    });

    return { ok: true, message: "" };
}

export function resetFilters() {
    store.setCatalogFilters({
        category: "all",
        sort: "none",
        query: "",
        minPrice: null,
        maxPrice: null
    });
}

export function setSort(sort) {
    store.setCatalogFilters({ sort: sort });
}

export function getByCategory(category) {
    const active = getActiveProducts();
    const result = [];

    for (let i = 0; i < active.length; i++) {
        if (category === "all" || active[i].category === category) {
            result.push(active[i]);
        }
    }

    return result;
}

export function filterBySearch(list, query) {
    if (query === "") {
        return list;
    }

    const result = [];
    const lowerQuery = query.toLowerCase();

    for (let i = 0; i < list.length; i++) {
        if (list[i].name.toLowerCase().includes(lowerQuery) || String(list[i].id) === query) {
            result.push(list[i]);
        }
    }

    return result;
}

export function filterByPrice(list, min, max) {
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

export function sortList(list, sort) {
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

export function getVisibleItems() {
    ensureCategoryFilter();
    const filters = store.getCatalogFilters();
    let list = getByCategory(filters.category);
    list = filterBySearch(list, filters.query);
    list = filterByPrice(list, filters.minPrice, filters.maxPrice);
    return sortList(list, filters.sort);
}

export function selectProduct(productId) {
    const product = findProduct(productId);

    if (product === null) {
        store.setSelectedId(null);
        return { ok: false, message: "Товар с ID " + productId + " не найден." };
    }

    if (product.isArchived) {
        store.setSelectedId(null);
        return { ok: false, message: "Товар с ID " + productId + " в архиве и недоступен для покупки." };
    }

    store.setSelectedId(productId);
    return { ok: true, message: "" };
}

export function clearSelection() {
    store.setSelectedId(null);
}

export function checkSelection() {
    const selectedId = store.getSelectedId();

    if (selectedId === null) {
        return { ok: true, message: "" };
    }

    const product = findProduct(selectedId);

    if (product === null) {
        store.setSelectedId(null);
        return { ok: false, message: "Товар с ID " + selectedId + " больше не существует." };
    }

    if (product.isArchived) {
        store.setSelectedId(null);
        return { ok: false, message: "Товар с ID " + selectedId + " в архиве и недоступен для покупки." };
    }

    return { ok: true, message: "" };
}

export function getCategoryFiltersView() {
    ensureCategoryFilter();
    const catalog = store.getCatalog();
    const error = store.getCatalogError();
    const available = catalog !== null && error === "";
    const categories = available ? catalog.categories.slice() : [];

    return {
        available: available,
        categories: categories,
        category: store.getCatalogFilters().category
    };
}

export function getCatalogView() {
    const catalog = store.getCatalog();
    const error = store.getCatalogError();

    if (catalog === null || error !== "") {
        return { available: false, error: error, items: [], count: 0 };
    }

    const items = getVisibleItems();
    const active = getActiveProducts();
    const filters = store.getCatalogFilters();
    let emptyKind = "";

    if (active.length === 0) {
        emptyKind = "catalog";
    } else if (items.length === 0) {
        emptyKind = "query";
    }

    return {
        available: true,
        error: error,
        items: items,
        count: items.length,
        emptyKind: emptyKind,
        priceFiltered: filters.minPrice !== null || filters.maxPrice !== null
    };
}

export function getPromoView(slideIndex) {
    const ids = [7, 3, 1];
    const offers = [];

    for (let i = 0; i < ids.length; i++) {
        const product = findActiveProduct(ids[i]);

        if (product !== null) {
            offers.push(product);
        }
    }

    const filters = store.getCatalogFilters();
    const filtersEmpty = filters.query === "" && filters.category === "all" &&
        filters.minPrice === null && filters.maxPrice === null;
    const visible = offers.length > 0 && filtersEmpty;
    const total = offers.length;
    let index = 0;

    if (total > 0) {
        const raw = Number.isFinite(slideIndex) ? Math.trunc(slideIndex) : 0;
        index = ((raw % total) + total) % total;
    }

    let offer = null;

    if (visible) {
        const product = offers[index];
        offer = {
            id: product.id,
            name: product.name,
            description: product.description,
            price: product.price
        };
    }

    return { visible: visible, index: index, total: total, offer: offer };
}

export function getDetailsView() {
    const selectedId = store.getSelectedId();

    if (selectedId === null) {
        return { state: "empty", product: null };
    }

    const product = findActiveProduct(selectedId);

    if (product === null) {
        return { state: "unavailable", product: null };
    }

    const description = typeof product.description === "string" && product.description.trim() !== ""
        ? product.description
        : "Описание не указано";

    return {
        state: "product",
        product: {
            id: product.id,
            name: product.name,
            category: product.category,
            price: product.price,
            description: description
        }
    };
}

export function copyCatalog(state) {
    const products = [];

    for (let i = 0; i < state.products.length; i++) {
        const product = state.products[i];
        products.push({
            id: product.id,
            name: product.name,
            category: product.category,
            price: product.price,
            description: typeof product.description === "string" ? product.description : "",
            isArchived: product.isArchived
        });
    }

    return {
        products: products,
        categories: state.categories.slice(),
        nextProductId: state.nextProductId
    };
}
