import { MIN_NAME_LENGTH } from "./constants.js";
import { isValidNameText } from "./validators.js";
import {
    getProfile,
    getIsLoggedIn,
    getOrders,
    commitProfile,
    setLoggedIn,
    loadBank
} from "./store.js";

export function register(form) {
    const name = typeof form.name === "string" ? form.name.trim() : "";
    const email = typeof form.email === "string" ? form.email.trim().toLowerCase() : "";

    if (getProfile() !== null) {
        return {
            ok: false,
            message: "Профиль уже создан. Войдите с сохранённым email — повторная регистрация его не перезапишет.",
            storageFailed: false
        };
    }

    if (!isValidNameText(name, MIN_NAME_LENGTH)) {
        return {
            ok: false,
            message: "Имя должно содержать не менее двух символов.",
            storageFailed: false
        };
    }

    if (email === "") {
        return {
            ok: false,
            message: "Введите email.",
            storageFailed: false
        };
    }

    if (form.emailValid !== true) {
        return {
            ok: false,
            message: "Введите корректный email, например alexey.student.demo@gmail.com.",
            storageFailed: false
        };
    }

    const error = commitProfile({ name: name, email: email });

    if (error !== "") {
        return {
            ok: false,
            message: "Не удалось сохранить профиль в браузере.",
            storageFailed: true
        };
    }

    setLoggedIn(true);
    loadBank();

    return { ok: true, message: "", storageFailed: false };
}

export function login(emailRaw) {
    const email = typeof emailRaw === "string" ? emailRaw.trim().toLowerCase() : "";
    const profile = getProfile();

    if (email === "") {
        return { ok: false, message: "Введите email." };
    }

    if (profile === null) {
        return { ok: false, message: "Профиль не найден. Сначала зарегистрируйтесь." };
    }

    if (email !== profile.email) {
        return { ok: false, message: "Профиль не найден." };
    }

    setLoggedIn(true);
    loadBank();

    return { ok: true, message: "" };
}

export function signInWithGoogle() {
    const GOOGLE_DEMO_ACCOUNT = { name: "Алексей", email: "alexey.student.demo@gmail.com" };
    const current = getProfile();

    if (current !== null && current.email !== GOOGLE_DEMO_ACCOUNT.email) {
        return {
            ok: false,
            message: "Профиль уже создан с другим email. Вход через Google доступен для учебного аккаунта " + GOOGLE_DEMO_ACCOUNT.email + ".",
            storageFailed: false
        };
    }

    if (current === null) {
        const error = commitProfile({ name: GOOGLE_DEMO_ACCOUNT.name, email: GOOGLE_DEMO_ACCOUNT.email });

        if (error !== "") {
            return {
                ok: false,
                message: "Не удалось сохранить профиль Google в браузере.",
                storageFailed: true
            };
        }
    }

    setLoggedIn(true);
    loadBank();

    return { ok: true, message: "", storageFailed: false };
}

export function logout() {
    setLoggedIn(false);
}

export function countProfileOrders() {
    const profile = getProfile();

    if (profile === null) {
        return 0;
    }

    const orders = getOrders();
    let count = 0;

    for (let i = 0; i < orders.length; i++) {
        if (orders[i].userEmail.toLowerCase() === profile.email) {
            count++;
        }
    }

    return count;
}

export function buildAccountView() {
    const profile = getProfile();

    return {
        loggedIn: getIsLoggedIn() === true && profile !== null,
        profile: profile,
        ordersCount: countProfileOrders(),
        exists: profile !== null
    };
}
