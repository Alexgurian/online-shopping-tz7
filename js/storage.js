export const READ_ACCESS_ERROR = "Не удалось прочитать сохранённые данные. Начните с пустой корзины.";
export const WRITE_ERROR = "Не удалось сохранить данные в браузере. Проверьте настройки хранилища.";

export function readKey(key) {
    let raw;

    try {
        raw = localStorage.getItem(key);
    } catch (error) {
        return { status: "access", value: null };
    }

    if (raw === null) {
        return { status: "missing", value: null };
    }

    try {
        return { status: "ok", value: JSON.parse(raw) };
    } catch (error) {
        return { status: "json", value: null };
    }
}

export function writeKey(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return { ok: true };
    } catch (error) {
        return { ok: false, error: WRITE_ERROR };
    }
}
