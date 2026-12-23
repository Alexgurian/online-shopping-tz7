# Полка — Online Shopping. Frontend v7.0 (ТЗ №7: ES-модули)

Учебный интернет-магазин на чистых HTML/CSS/JS: каталог, корзина, личный кабинет, банк
(Debit/Credit), оформление и оплата заказов, учебная админ-панель и аналитика продаж.
Все данные хранятся в `localStorage` браузера. Приложение разделено на нативные ES-модули
в папке `js/`, точка входа одна — `js/main.js`.

Оформление и поведение интерфейса — «Полка» (как в ТЗ №6): шапка с поиском, промо-слайдер,
карточки товаров с фотографиями (`products.png`) и кнопкой «В корзину», диалог товара,
тост-уведомления, корзина с фото, пустые состояния. Разметка — `index.html` (из «Полки»,
в неё добавлены только служебные `data-action` / `data-product-id` для делегирования),
стили — `style.css` (перенесён из «Полки» с удалением 9 служебных CSS-комментариев — на вид
и правила это не влияет, комментариев в файле нет), спрайт товаров — `products.png`
(перенесён из «Полки» 1:1, без изменений).

## Запуск

ES-модули не работают через `file://`, поэтому нужен локальный HTTP-сервер:

```bash
cd "База знаний по учёбе/OnlineShopping_TZ7"
python3 -m http.server 8000
```

Открыть в браузере: http://localhost:8000/ (не открывать `index.html` двойным кликом —
через `file://` модули будут заблокированы CORS).

## Учебный профиль

- Имя: `Алексей`
- Email: `alexey.student.demo@gmail.com`

Пароля нет: вход только по учебному email (имитация). Профиль создаётся один раз при
регистрации; повторная регистрация не перезаписывает сохранённый профиль. Выход и
перезагрузка страницы выключают режим администратора и сбрасывают сессию.

## Вход через Google (учебный)

Реального OAuth, Google-скриптов и сетевых запросов нет — это демо-имитация, которая
показывает кнопку стороннего входа без внешних зависимостей. Демо-аккаунт всегда один:
**Алексей / `alexey.student.demo@gmail.com`**; сеть не используется, поэтому вход работает
и без интернета.

- кнопка `#google-signin` («Войти через Google») в блоке `#account-forms` (`index.html`,
  раздел «Вход», `type="button"`, рядом подпись про учебный демо-вход);
- обработчик в `js/main.js`: `attachHandlers()` → `onGoogleSignInClick()`;
- `onGoogleSignInClick()` вызывает `signInWithGoogle()` из `js/account.js`
  (`account.signInWithGoogle`);
- `signInWithGoogle()` подставляет демо-профиль `{name: "Алексей",
  email: "alexey.student.demo@gmail.com"}`, сохраняет его в `os_profile` (если
  профиля не было; профиль с другим email не перезаписывает и возвращает ошибку),
  включает сессию `setLoggedIn(true)` и загружает счета `loadBank()` (при отсутствии
  `os_bank` появляются стартовые 10000 / 30000 / 0);
- после успеха `main.js` вызывает `finishLogin()`: отрисовка кабинета/истории/банка,
  переход в личный кабинет (или продолжение оформления, если вход запрошен из чекаута)
  и тост «Добро пожаловать, Алексей!».

Подробная цепочка шагов (§3) и проверка в DevTools (§4) — в
`docs/workflow/online-shopping-tz7/FILES_AND_DB.md` §1, §3 и §4.

## Точка входа и порядок запуска

`index.html` подключает ровно один скрипт перед `</body>`:
`<script type="module" src="./js/main.js"></script>`.

`js/main.js` в `init()` запускает модули в строгом порядке:

1. `store.loadCatalog()`; если `store.getCatalogError() !== ""` → `store.setStorageError(...)`.
2. `store.loadOrderAdmin()`.
3. `store.loadCart()` (видит уже загруженный каталог, отбрасывает позиции без товара).
4. `store.loadProfile()`; `store.loadOrders()`; если `store.getOrdersError() !== ""` →
   `store.setStorageError(...)`; `store.loadBank()`.
5. `attachHandlers()` — статические слушатели и делегирование на контейнеры (`#category-filters`,
   `#catalog`, `#cart`, `#history`, `#products-body`, `#categories-list`, `#admin-orders-list`),
   ровно один раз, до первой отрисовки.
6. `ui.showStorageError(store.getStorageError())`.
7. `openView("catalog")` — `ui.showView` + отрисовка каталога (фильтры, список, детали); затем
   стартовая дорисовка корзины, личного кабинета и истории заказов.

Импорт модулей ничего не пишет в `localStorage`, не создаёт заказы/операции и не вешает
слушателей. `window.confirm` вызывается только через `main.confirmAction`, переданный в
`admin.deleteProduct`.

## Модули (14 файлов в `js/`)

| Файл | Назначение | Что экспортирует |
|---|---|---|
| `js/constants.js` | Ключи localStorage, начальные данные, лимиты, коды статусов | `PROFILE_KEY`, `CART_KEY`, `ORDERS_KEY`, `CATALOG_KEY`, `ORDER_ADMIN_KEY`, `BANK_KEY`, `INITIAL_PRODUCTS`, `INITIAL_CATEGORIES`, `INITIAL_NEXT_PRODUCT_ID`, `MIN_NAME_LENGTH`, `MIN_ADDRESS_LENGTH`, `FULFILLMENT_STATUSES`, `DEMO_CREATED`, `DEMO_PAID`, `PAYMENT_METHODS`, `BANK_CREDIT_LIMIT`, `BANK_START_DEBIT`, `BANK_INTEREST_PERCENT`, `BANK_TYPES`, `PAYMENT_DEBIT`, `PAYMENT_CREDIT`, `ANALYTICS_TOP_LIMIT` |
| `js/validators.js` | Чистые проверки и разбор значений (без DOM и storage) | `isValidNameText`, `normalizeProfile`, `isValidEntityId`, `parseIntegerText`, `parsePositiveIdText`, `isDigitsOnly`, `parsePositiveInteger`, `parseOptionalPrice`, `isValidPriceValue`, `isValidQuantity`, `isValidPaymentMethod`, `normalizeCartPosition`, `isValidProduct`, `isValidCatalog`, `isValidOrder`, `isValidTransaction`, `isValidBankState`, `isValidOrderAdminRecord`, `isValidOrderAdminList` |
| `js/format.js` | Форматтеры текста (цена, дата, средний чек, названия статусов) | `priceText`, `formatOrderDate`, `formatAverage`, `fulfillmentTitle`, `bankTypeTitle` |
| `js/storage.js` | Единственное место работы с `localStorage` и JSON | `READ_ACCESS_ERROR`, `WRITE_ERROR`, `readKey`, `writeKey` |
| `js/store.js` | Единственное состояние приложения, загрузка и подтверждённая запись | `loadCatalog`, `loadOrderAdmin`, `loadCart`, `loadProfile`, `loadOrders`, `loadBank`, `commitProfile`, `commitCart`, `commitOrders`, `commitCatalog`, `commitOrderAdmin`, `commitBank`, `getProfile`, `getIsLoggedIn`, `getIsAdmin`, `canUseAdmin`, `getCart`, `getOrders`, `getOrdersError`, `getCatalog`, `getCatalogError`, `getOrderAdmin`, `getOrderAdminError`, `getBank`, `getBankError`, `getStorageError`, `getCatalogFilters`, `getSelectedId`, `getEditingProductId`, `getActiveAdminTab`, `setLoggedIn`, `setAdmin`, `setCatalogFilters`, `setSelectedId`, `setEditingProductId`, `setActiveAdminTab`, `setStorageError` |
| `js/catalog.js` | Товары и категории в памяти, фильтры/поиск/сортировка, выбор товара, view-данные каталога | `findProduct`, `findActiveProduct`, `getActiveProducts`, `categoryExists`, `countProductsInCategory`, `cartHasProduct`, `orderNumbersWithProduct`, `ensureCategoryFilter`, `applyFilters`, `resetFilters`, `setSort`, `getByCategory`, `filterBySearch`, `filterByPrice`, `sortList`, `getVisibleItems`, `selectProduct`, `clearSelection`, `checkSelection`, `getCategoryFiltersView`, `getCatalogView`, `getDetailsView`, `getPromoView`, `copyCatalog` |
| `js/cart.js` | Корзина: позиции, количество, сумма по текущему каталогу, `empty`/`loggedIn` для вида | `findPosition`, `addPosition`, `changeQuantity`, `removePosition`, `clearCart`, `buildCartView` |
| `js/account.js` | Учебный профиль: регистрация, вход, выход, счётчики; учебный вход через Google `signInWithGoogle()` (демо-профиль без сети/OAuth) | `register`, `login`, `signInWithGoogle`, `logout`, `countProfileOrders`, `buildAccountView` |
| `js/orders.js` | Оформление заказа (гость → вход → продолжение), история, снимок позиций и сумм | `nextOrderId`, `findOrderById`, `findUnavailableCartProduct`, `getHistoryOrders`, `prepareCheckout`, `createOrder`, `buildCheckoutView` |
| `js/bank.js` | Debit/Credit: пополнение, перевод, погашение, оплата заказа, признак оплаты | `isPaymentOperation`, `isOrderPaid`, `getOrderStatus`, `topUpDebit`, `transferCreditToDebit`, `repayDebitToCredit`, `payOrder`, `buildBankView` |
| `js/admin.js` | Допуск в админ-режим, CRUD товаров и категорий, стадии заказов, view-данные админки | `canUseAdmin`, `enterAdminMode`, `resetAdminMode`, `getOrderStage`, `copyOrderAdminList`, `changeOrderStage`, `buildCategorySelectView`, `buildProductFormView`, `selectProductForEdit`, `readProductForm`, `submitProductForm`, `toggleProductArchive`, `deleteProduct`, `addCategory`, `renameCategory`, `deleteCategory`, `buildAdminView`, `buildAdminProductsView`, `buildAdminCategoriesView`, `buildAdminOrdersView` |
| `js/analytics.js` | Аналитика продаж по оплаченным заказам и топ-5 товаров | `calculateAnalytics`, `buildAnalytics` |
| `js/ui.js` | Весь DOM (разметка «Полки»): ссылки, отрисовка view-объектов, промо, диалог, сообщения, чтение полей; доменные операции не вызывает | `showView`, `showAdminTab`, `setMessage`, `showAdminMessage`, `showStorageError`, `showHistoryMessage`, `hideHistoryMessage`, `readInput`, `setInput`, `resetForm`, `resetFilterInputs`, `getCheckedPayment`, `getOrderFilters`, `getProductCategoryValue`, `isViewVisible`, `drawCategoryFilters`, `drawCatalog`, `drawPromo`, `drawDetails`, `drawCart`, `drawAccount`, `updateAuthStatus`, `drawHistory`, `drawCheckout`, `drawBank`, `drawAdminShell`, `drawAdminProducts`, `drawAdminCategories`, `drawAdminOrders`, `drawAnalytics`, `drawProductForm`, `drawProductCategorySelect` |
| `js/main.js` | Точка входа: `init()`, `attachHandlers()`, навигация, обработчики действий; ничего не считает и не пишет в storage | экспортов нет |

## За что отвечает каждый файл

Полный разбор ролей всех файлов проекта (`index.html`, `style.css`, `products.png`,
14 модулей `js/`, `old/`, `screenshots/`, отчёт, ZIP и служебные файлы
`docs/workflow/online-shopping-tz7/`) с экспортами и импортами — в
`docs/workflow/online-shopping-tz7/FILES_AND_DB.md` §2.

## Зависимости между модулями (import)

Без циклов: L0 < L1 < L2 < L3 < L4 < L5. Стрелка = `import`.

- L0 (без импортов): `constants.js`, `format.js`, `storage.js`.
- L1: `validators.js` → `constants`.
- L2: `store.js` → `constants`, `validators`, `storage`.
- L3:
  - `catalog.js` → `validators`, `store`;
  - `cart.js` → `store`, `catalog`;
  - `account.js` → `constants`, `validators`, `store`;
  - `orders.js` → `constants`, `validators`, `store`, `catalog`, `cart`, `format`;
  - `bank.js` → `constants`, `validators`, `store`, `orders`, `format`;
  - `analytics.js` → `constants`, `store`, `bank`;
  - `admin.js` → `constants`, `validators`, `store`, `catalog`, `orders`, `bank`, `format`.
- L4: `ui.js` → `format` (и только).
- L5: `main.js` → 10 модулей напрямую (`ui`, `store`, `catalog`, `cart`, `account`, `orders`, `bank`, `admin`, `analytics`, `validators`), `constants`/`format`/`storage` — транзитивно через них (достижимы все 14); `main.js` не импортируется никем.

Правила: `localStorage` встречается только в `storage.js`; `ui.js` не импортирует доменные
модули и `store`; `store.js` не импортирует доменные модули, `ui` и `main`; `constants`,
`validators`, `format` не импортируют магазин; `storage.js` импортов не имеет. Между
`catalog`, `cart`, `account`, `orders`, `bank`, `analytics`, `admin` взаимных импортов нет.

## Карта переноса: старая функция → новый модуль

Формат: `старое имя` → `модуль.имя` (примечание). 178 позиций из 10 старых файлов.

### Было в `old/data.js` (1)

`items` → `constants.INITIAL_PRODUCTS`.

### Было в `old/storage.js` (17)

`PROFILE_KEY` → `constants.PROFILE_KEY`; `CART_KEY` → `constants.CART_KEY`; `ORDERS_KEY` →
`constants.ORDERS_KEY`; `storageError` → `store` (state.storageError); `ordersError` → `store`
(state.ordersError); `readStorage` → `storage.readKey`; `writeStorage` → `storage.writeKey`;
`loadProfileFromStorage` → `store.loadProfile` (+ `validators.normalizeProfile`);
`saveProfileToStorage` → `store.commitProfile`; `loadCartFromStorage` → `store.loadCart`
(+ `validators.normalizeCartPosition`); `saveCartToStorage` → `store.commitCart`;
`isValidOrder` → `validators.isValidOrder`; `loadOrdersFromStorage` → `store.loadOrders`;
`saveOrdersToStorage` → `store.commitOrders`; `showStorageError` → `ui.showStorageError`
(+ вызовы в `main`).

### Было в `old/catalog-store.js` (24)

`CATALOG_KEY` → `constants.CATALOG_KEY`; `ORDER_ADMIN_KEY` → `constants.ORDER_ADMIN_KEY`;
`INITIAL_CATEGORIES` → `constants.INITIAL_CATEGORIES`; `FULFILLMENT_STATUSES` →
`constants.FULFILLMENT_STATUSES`; `catalogState` → `store` (state.catalog); `catalogError` →
`store` (state.catalogError); `orderAdmin` → `store` (state.orderAdmin); `orderAdminError` →
`store` (state.orderAdminError); `makeInitialCatalog` → `store` (внутри `loadCatalog`);
`isValidProduct` → `validators.isValidProduct`; `isValidCatalog` → `validators.isValidCatalog`;
`copyCatalog` → `catalog.copyCatalog`; `loadCatalog` → `store.loadCatalog`; `commitCatalog` →
`store.commitCatalog`; `findProduct` → `catalog.findProduct`; `findActiveProduct` →
`catalog.findActiveProduct`; `getActiveProducts` → `catalog.getActiveProducts`;
`categoryExists` → `catalog.categoryExists`; `isValidOrderAdminRecord` →
`validators.isValidOrderAdminRecord`; `isValidOrderAdminList` → `validators.isValidOrderAdminList`;
`loadOrderAdmin` → `store.loadOrderAdmin`; `getOrderStage` → `admin.getOrderStage`;
`copyOrderAdminList` → `admin.copyOrderAdminList`; `commitOrderAdmin` → `store.commitOrderAdmin`;
`fulfillmentTitle` → `format.fulfillmentTitle`.

### Было в `old/catalog.js` (14)

`catalogBox`, `counter`, `categoryFilters` (DOM-ссылки) → `ui`; `el` → `ui` (внутренняя);
`priceText` → `format.priceText`; `ensureCategoryFilter` → `catalog.ensureCategoryFilter`;
`makeCategoryButton` → `ui` (внутри `drawCategoryFilters`); `drawCategoryFilters` →
`ui.drawCategoryFilters`; `getByCategory` → `catalog.getByCategory`; `filterBySearch` →
`catalog.filterBySearch`; `filterByPrice` → `catalog.filterByPrice`; `sortList` →
`catalog.sortList`; `getVisibleItems` → `catalog.getVisibleItems`; `makeCard` → `ui` (внутри
`drawCatalog`); `drawList` → `ui.drawCatalog` (данные — `catalog.getCatalogView`).

### Было в `old/cart.js` (16)

`cart` → `store` (state.cart); `cartBox`, `cartPositions`, `cartUnits`, `cartTotal`,
`cartMessage`, `cartWarning` → `ui`; `persistCart` → `store.commitCart` (вызовы из `cart.*`);
`findPosition` → `cart.findPosition`; `addPosition` → `cart.addPosition`; `changeQuantity` →
`cart.changeQuantity`; `removePosition` → `cart.removePosition`; `clearCart` → `cart.clearCart`;
`updateCartSummary` → `ui` (внутри `drawCart`); `makeMinusButton`, `makePlusButton`,
`makeRemoveButton`, `makeCartRow`, `makeUnavailableRow` → `ui` (внутри `drawCart`); `drawCart` →
`ui.drawCart` (данные — `cart.buildCartView`).

### Было в `old/account.js` (31)

`profile`, `isLoggedIn`, `orders` (глобалы) → `store`; DOM-ссылки (`registerForm` …
`authStatus`, `checkout*`, `account*`, `history*`) → `ui`; `setNodeMessage` → `ui.setMessage`;
`initAccount` → `main.init` (загрузка) + `store`; `countProfileOrders` →
`account.countProfileOrders`; `updateAuthStatus` → `ui.updateAuthStatus`; `drawAccount` →
`ui.drawAccount` (данные — `account.buildAccountView`); `logout` → `account.logout`;
`formatOrderDate` → `format.formatOrderDate`; `makeOrderCard` → `ui` (внутри `drawHistory`);
`showHistoryMessage` → `ui.showHistoryMessage`; `drawHistory` → `ui.drawHistory`; `drawCheckout`
→ `ui.drawCheckout` (данные — `orders.buildCheckoutView`); `nextOrderId` → `orders.nextOrderId`;
`findUnavailableCartProduct` → `orders.findUnavailableCartProduct`; `openCheckout` →
`orders.prepareCheckout`; `handleCheckoutSubmit` → `orders.createOrder` (+
`main.onCheckoutSubmit`); submit регистрации → `main.onRegisterSubmit` + `account.register`;
submit входа → `main.onLoginSubmit` + `account.login`; submit оформления →
`main.onCheckoutSubmit`; `#checkout-button` → `main.onCheckoutClick`; `#back-to-cart` →
`main.onBackToCartClick`; `#account-history` → `main.onAccountHistoryClick`; `#account-bank` →
`main.onAccountBankClick`; `#logout-button` → `main.onLogoutClick`.

### Было в `old/analytics.js` (6)

`readAnalyticsBank` → удалена (данные из `store.getBank`/`getBankError`); `isPaymentOperation` →
`bank.isPaymentOperation`; `calculateAnalytics` → `analytics.calculateAnalytics`;
`buildAnalytics` → `analytics.buildAnalytics`; `formatAverage` → `format.formatAverage`.

### Было в `old/bank.js` (38)

`BANK_KEY`, `BANK_CREDIT_LIMIT`, `BANK_START_DEBIT`, `BANK_INTEREST_PERCENT`, `BANK_TYPES` →
`constants`; `bankState`, `bankError` → `store`; DOM-ссылки (`bankMessage` … `repayMessage`) →
`ui`; `setBankMessage` → `ui.setMessage`; `makeInitialBank` → `store` (внутри `loadBank`);
`isValidTransaction`, `isValidBankState` → `validators`; `loadBankFromStorage` →
`store.loadBank`; `initBank` → `store.loadBank`; `makeBankCopy` → `bank` (внутренняя);
`nextBankTransactionId` → `bank` (внутренняя); `addBankTransaction` → `bank` (внутренняя);
`commitBankState` → `store.commitBank`; `parseAmount` → `validators.parsePositiveInteger`;
`bankAccessError` → `bank` (внутренняя); `topUpDebit` → `bank.topUpDebit`;
`transferCreditToDebit` → `bank.transferCreditToDebit`; `repayDebitToCredit` →
`bank.repayDebitToCredit`; `findOrderById` → `orders.findOrderById`; `isOrderPaid` →
`bank.isOrderPaid`; `getOrderStatus` → `bank.getOrderStatus`; `payOrder` → `bank.payOrder`;
`bankTypeTitle` → `format.bankTypeTitle`; `drawBankHistory` → `ui` (внутри `drawBank`, данные —
`bank.buildBankView`); `drawBank` → `ui.drawBank`; submit форм topup / credit-transfer / repay →
`main.onBankTopUpSubmit` / `main.onCreditTransferSubmit` / `main.onRepaySubmit`;
`bankLoginButton` click → `main.onBankLoginClick`.

### Было в `old/admin.js` (50)

`isAdmin`, `editingProductId`, `activeAdminTab` → `store` (сессия); DOM-ссылки (`adminLock` …
`analyticsTop`) → `ui`; `canUseAdmin` → `store.canUseAdmin` (+ `admin.canUseAdmin`);
`setAdminMessage` → `ui.showAdminMessage`; `resetAdminMode` → `admin.resetAdminMode`;
`enterAdminMode` → `admin.enterAdminMode`; `drawAdminTab` → `ui.showAdminTab`; `drawAdmin` →
`main.renderAdminView` (`ui.drawAdminShell` + `admin.build…` + `ui.draw…`); `refreshAdminViews` →
`main.refreshAdminViews`; `refreshAfterCatalogChange` → `main.refreshAfterCatalogChange`;
`cartHasProduct` → `catalog.cartHasProduct`; `orderNumbersWithProduct` →
`catalog.orderNumbersWithProduct`; `findAdminOrder` → `orders.findOrderById`; `makeProductRow` →
`ui` (внутри `drawAdminProducts`); `drawAdminProducts` → `ui.drawAdminProducts` (данные —
`admin.buildAdminProductsView`); `updateProductCategorySelect` → `ui.drawProductCategorySelect`
(данные — `admin.buildCategorySelectView`); `resetProductForm` → `main` +
`admin.buildProductFormView` + `ui.drawProductForm` (`ui.resetForm("#product-form")`);
`selectProductForEdit` → `admin.selectProductForEdit`; `readProductForm` →
`admin.readProductForm`; `submitProductForm` → `admin.submitProductForm`;
`toggleProductArchive` → `admin.toggleProductArchive`; `deleteProduct` →
`admin.deleteProduct`; `countProductsInCategory` → `catalog.countProductsInCategory`;
`findCategoryDuplicate` → `admin` (внутренняя); `drawAdminCategories` →
`ui.drawAdminCategories` (данные — `admin.buildAdminCategoriesView`); `addCategory` →
`admin.addCategory`; `renameCategory` → `admin.renameCategory`; `deleteCategory` →
`admin.deleteCategory`; `setOrdersNotice` → `ui.showAdminMessage("#orders-message", …)`;
`makeStageButton` → `ui` (внутри `drawAdminOrders`); `makeAdminOrderCard` → `ui` (внутри
`drawAdminOrders`); `drawAdminOrders` → `ui.drawAdminOrders` (данные —
`admin.buildAdminOrdersView`); `changeOrderStage` → `admin.changeOrderStage`; `makeTopProductRow`
→ `ui` (внутри `drawAnalytics`); `drawAnalytics` → `ui.drawAnalytics` (данные —
`analytics.buildAnalytics`); submit `product-form` / click `product-edit-by-id` / `product-new` /
change фильтров / submit `category-add-form` / admin tabs / `admin-enter` / `admin-exit` /
`admin-lock-button` → `main` (`onProductFormSubmit`, `onProductEditById`, `onProductNew`,
`onOrderFiltersChange`, `onCategoryAddSubmit`, `onAdminTabClick`, `onAdminEnterClick`,
`onAdminExitClick`, `onAdminLockClick`); делегирование строк таблиц/категорий/стадий → `main`
(`onProductsTableClick`, `onCategoriesListClick`, `onAdminOrdersClick`).

### Было в `old/script.js` (35)

`selectedCategory`, `selectedSort`, `searchQuery`, `minPrice`, `maxPrice`, `selectedId` →
`store` (сессия); DOM-ссылки (`upButton` … `addButton`, `navButtons`) → `ui`; `setMessage` →
`ui.setMessage`; `showView` → `main.openView` (`ui.showView` + отрисовка); `refreshBuyerViews` →
`main.refreshBuyerViews`; `readPrice` → `validators.parseOptionalPrice`; `priceIsValid` →
`validators.isValidPriceValue`; `applyFilters` → `catalog.applyFilters` + `main.onPricesSubmit`
(submit формы `#prices`) и `main.onSearchSubmit` / `main.onSearchInput` (поиск по названию и ID);
`resetFilters` → `catalog.resetFilters` + `main.onResetFilters` + `ui.resetFilterInputs`;
`clearSelection` → `catalog.clearSelection`; `selectProduct` →
`catalog.selectProduct`; `drawDetails` → `ui.drawDetails` (данные — `catalog.getDetailsView`);
sort-up/sort-down click → `main.onSortChange` (`<select id="sort">`, + `catalog.setSort`); `#apply` /
`#reset` → `main.onPricesSubmit` / `main.onResetFilters`; `#show-id` → `main.onSearchSubmit`
(поиск по ID в поле `#search`, отдельной кнопки в «Полке» нет);
`#add-to-cart` → `main.onAddToCartClick`; `#clear-cart` → `main.onClearCartClick`; `navButtons` click →
`main.onNavClick`; полоса корзины (`#mini-cart-button` … `#mini-total`) → `main.openView("cart")`
(в «Полке» заменена бейджем `#cart-badge` в навигации); startup (`loadCatalog` …
`showStorageError`) → `main.init` + `store.load*` / `store.setStorageError`.

## JSON-база (localStorage): 6 ключей (без миграции)

Рабочая база — это `localStorage` браузера: 6 ключей `os_` со значениями в JSON.
В корне проекта рядом лежит `db.json` — эталонный JSON-снимок этой же базы с начальными
значениями (9 товаров, 3 категории, `nextProductId` 10, пустые корзина/заказы/стадии,
`os_profile` и `os_bank` = `null`). Приложение `db.json` не читает (ТЗ7 — без сети и
fetch); файл нужен для наглядности на защите и для быстрой загрузки базы в DevTools.
Единственное место работы с `localStorage` и JSON —
`js/storage.js` (`readKey` / `writeKey`), остальные модули читают и пишут только
через `js/store.js` (`load*` / `commit*`). Форматы и имена ключей сохранены 1:1;
миграция не выполняется.

| Ключ | Формат | Кто читает / пишет |
|---|---|---|
| `os_profile` | `{name, email}`; ключа нет → профиль не создаётся | `store.loadProfile` / `store.commitProfile` (вызывают `account.register`, `account.signInWithGoogle`) |
| `os_cart` | `[{productId, quantity}]`; ключа нет → `[]` | `store.loadCart` / `store.commitCart` (вызывают `cart.*`, `orders.createOrder`) |
| `os_orders` | `[{id, createdAt, userEmail, items:[{productId, name, price, quantity}], total, paymentMethod, status}]`; ключа нет → `[]` | `store.loadOrders` / `store.commitOrders` (пишет `orders.createOrder`) |
| `os_catalog` | `{products:[{id, name, category, price, description, isArchived}], categories:[...], nextProductId}`; ключа нет → 9 начальных товаров, 3 категории, `nextProductId: 10`, значение записывается | `store.loadCatalog` / `store.commitCatalog` (пишут функции `admin.*`) |
| `os_order_admin` | `[{orderId, fulfillmentStatus}]`; ключа нет → `[]` без записи | `store.loadOrderAdmin` / `store.commitOrderAdmin` (пишет `admin.changeOrderStage`) |
| `os_bank` | `{userEmail, debitBalance, creditLimit, creditDebt, transactions:[{id, createdAt, type, amount, interest, orderId, debitAfter, debtAfter}]}`; ключа нет при наличии профиля → Debit 10000, лимит 30000, долг 0, значение записывается | `store.loadBank` / `store.commitBank` (пишут `bank.topUpDebit`, `transferCreditToDebit`, `repayDebitToCredit`, `payOrder`) |

Повреждённые значения не перезаписываются: показывается сообщение об ошибке, а изменения
каталога/заказов/стадий/счетов блокируются, чтобы не потерять данные. Сессионные значения
(`isLoggedIn`, `isAdmin`, `editingProductId`, `activeAdminTab`, фильтры, `selectedId`) в
`localStorage` не пишутся и сбрасываются перезагрузкой страницы. Стартовые счета
повторно не выдаются (только при отсутствии `os_bank`), `products: []` — валидный
пустой каталог. Схема ключей, правила и проверка в DevTools — в
`docs/workflow/online-shopping-tz7/FILES_AND_DB.md` §1 и §4.

## Папка `old/`

В `old/` лежит резервная версия ТЗ №6: 10 старых глобальных скриптов (`data.js`, `storage.js`,
`catalog-store.js`, `catalog.js`, `cart.js`, `account.js`, `bank.js`, `analytics.js`,
`admin.js`, `script.js`). Эти файлы **не подключены** к `index.html` и **не импортируются**
модулями — сохранены только для истории и сверки поведения. Прежние артефакты ТЗ №6
(`README.txt`, `документация.txt`, `B.json`, отчёт) остались в папке `OnlineShopping_TZ6`.

## Осознанные отклонения от ТЗ №6

1. Форматтеры вынесены в отдельный 14-й модуль `js/format.js` (общий для `ui` и доменных
   сообщений, чтобы доменные модули не импортировали `ui`).
2. Ошибка аналитики при повреждённом `os_bank` формируется из единого чтения через
   `storage`/`store`: `"Аналитика недоступна: " + bankError + " (os_bank)"`. Остальные тексты
   ошибок сохранены дословно.
3. `bank.getOrderStatus` принимает `orderId` (а не объект заказа) — внутренний вызов.
4. События динамических кнопок проводятся через `data-action` и делегирование на постоянные
   контейнеры. Разметка, стили и спрайт товаров взяты из версии «Полка» (ТЗ №6(1)): карточки
   с фото и «В корзину», промо-слайдер, диалог товара, тост, счётчик-число, пустые состояния.
   В разметку добавлены только служебные `data-action`/`data-product-id` для делегирования;
   `style.css` перенесён из «Полки» с удалением 9 служебных CSS-комментариев (на вид и
   правила не влияет), `products.png` — 1:1 без изменений; `old/` остаётся резервной версией
   без подключения.
