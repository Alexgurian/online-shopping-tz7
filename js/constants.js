export const PROFILE_KEY = "os_profile";
export const CART_KEY = "os_cart";
export const ORDERS_KEY = "os_orders";
export const CATALOG_KEY = "os_catalog";
export const ORDER_ADMIN_KEY = "os_order_admin";
export const BANK_KEY = "os_bank";

export const INITIAL_PRODUCTS = [
    {
        id: 1,
        name: "Ноутбук",
        category: "Электроника",
        price: 85000,
        description: "14-дюймовый ноутбук для учёбы и работы."
    },
    {
        id: 2,
        name: "Футболка",
        category: "Одежда",
        price: 1500,
        description: "Хлопковая футболка, размеры S–XL."
    },
    {
        id: 3,
        name: "Чайник",
        category: "Дом",
        price: 2800,
        description: "Электрический чайник на 1,7 литра."
    },
    {
        id: 4,
        name: "Телефон",
        category: "Электроника",
        price: 35000,
        description: "Смартфон с экраном 6,1 дюйма."
    },
    {
        id: 5,
        name: "Куртка",
        category: "Одежда",
        price: 6200,
        description: "Демисезонная куртка с капюшоном."
    },
    {
        id: 6,
        name: "Настольная лампа",
        category: "Дом",
        price: 3900,
        description: "Лампа с регулировкой яркости."
    },
    {
        id: 7,
        name: "Наушники",
        category: "Электроника",
        price: 4500,
        description: "Беспроводные наушники, до 20 часов работы."
    },
    {
        id: 8,
        name: "Джинсы",
        category: "Одежда",
        price: 3200,
        description: "Прямые джинсы, размеры 28–36."
    },
    {
        id: 9,
        name: "Кружка",
        category: "Дом",
        price: 650,
        description: "Керамическая кружка на 350 мл."
    }
];

export const INITIAL_CATEGORIES = ["Электроника", "Одежда", "Дом"];
export const INITIAL_NEXT_PRODUCT_ID = 10;

export const MIN_NAME_LENGTH = 2;
export const MIN_ADDRESS_LENGTH = 5;

export const FULFILLMENT_STATUSES = ["NEW", "PROCESSING", "SHIPPED", "COMPLETED"];
export const DEMO_CREATED = "DEMO_CREATED";
export const DEMO_PAID = "DEMO_PAID";

export const PAYMENT_METHODS = ["Debit", "Credit"];

export const BANK_CREDIT_LIMIT = 30000;
export const BANK_START_DEBIT = 10000;
export const BANK_INTEREST_PERCENT = 10;
export const BANK_TYPES = ["TOP_UP", "CREDIT_TO_DEBIT", "DEBIT_TO_CREDIT", "PAYMENT_DEBIT", "PAYMENT_CREDIT"];
export const PAYMENT_DEBIT = "PAYMENT_DEBIT";
export const PAYMENT_CREDIT = "PAYMENT_CREDIT";

export const ANALYTICS_TOP_LIMIT = 5;
