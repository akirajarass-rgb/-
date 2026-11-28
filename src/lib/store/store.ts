"use client";

/*
  ХРАНИЛИЩЕ ДАННЫХ В БРАУЗЕРЕ.

  Данные лежат в localStorage — встроенном хранилище браузера, которое переживает
  перезагрузку страницы. Ограничение: данные видны только в этом браузере на этом устройстве.

  Все изменения идут через run(действие). Когда подключим базу данных, поменяется
  только этот файл: run() будет отправлять действие на сервер, а не в localStorage.
*/
import { useSyncExternalStore } from "react";
import { todayInAlmaty } from "@/lib/date";
import { DomainError } from "@/lib/domain/rules";
import { createSeed } from "@/lib/domain/seed";
import type { AppState, CurrentUser } from "@/lib/types";

const DATA_KEY = "akira-fitness:data:v1";
const AUTH_KEY = "akira-fitness:auth";

let state: AppState | null = null;
const listeners = new Set<() => void>();
let windowListenerAttached = false;

function emit() {
  listeners.forEach((l) => l());
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed?.version === 1 && Array.isArray(parsed.sessions)) return parsed;
    }
  } catch {
    // Хранилище недоступно (приватный режим) или данные повреждены — начинаем с демо-данных
  }
  return createSeed(todayInAlmaty());
}

function persist() {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(state));
  } catch {
    // Если сохранить не удалось, приложение продолжит работать до перезагрузки страницы
  }
}

function ensure(): AppState {
  if (!state) {
    state = load();
    persist();
  }
  return state;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!windowListenerAttached) {
    windowListenerAttached = true;
    // Если данные поменяли в другой вкладке (например, там открыт кабинет тренера) — обновляемся
    window.addEventListener("storage", (e) => {
      if (e.key === DATA_KEY) {
        state = load();
        emit();
      }
      if (e.key === AUTH_KEY) {
        authCache = undefined;
        emit();
      }
    });
  }
  return () => listeners.delete(listener);
}

/** Текущее состояние. На сервере — null (данные есть только в браузере). */
export function useAppState(): AppState | null {
  return useSyncExternalStore(subscribe, ensure, () => null);
}

export type ActionResult = { ok: true } | { ok: false; error: string };

/** Выполнить действие над данными. Ошибки правил возвращаются текстом для пользователя. */
export function run(action: (st: AppState) => AppState): ActionResult {
  try {
    state = action(ensure());
    persist();
    emit();
    return { ok: true };
  } catch (e) {
    if (e instanceof DomainError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Что-то пошло не так. Попробуйте ещё раз." };
  }
}

/** Вернуть демо-данные к исходному состоянию */
export function resetDemoData() {
  state = createSeed(todayInAlmaty());
  persist();
  emit();
}

/* ---------- Кто вошёл (демо-авторизация) ---------- */
/*
  Пока нет сервера, «вход» — это просто запоминание, кто вы: тренер или клиент.
  Храним в localStorage, чтобы вход сохранялся между сессиями.
  Пароли НЕ сохраняются: хранить их в браузере небезопасно. Настоящая проверка пароля
  появится вместе с базой данных.
*/

let authCache: CurrentUser | null | undefined;

function readAuth(): CurrentUser | null {
  if (authCache === undefined) {
    try {
      const raw = localStorage.getItem(AUTH_KEY);
      authCache = raw ? (JSON.parse(raw) as CurrentUser) : null;
    } catch {
      authCache = null;
    }
  }
  return authCache;
}

/** undefined — ещё не известно (идёт загрузка), null — никто не вошёл */
export function useCurrentUser(): CurrentUser | null | undefined {
  return useSyncExternalStore(subscribe, readAuth, () => undefined);
}

export function signIn(user: CurrentUser) {
  authCache = user;
  try {
    localStorage.setItem(AUTH_KEY, JSON.stringify(user));
  } catch {}
  emit();
}

export function signOut() {
  authCache = null;
  try {
    localStorage.removeItem(AUTH_KEY);
  } catch {}
  emit();
}

/** Снимок данных без подписки — для обработчиков событий */
export function getState(): AppState {
  return ensure();
}
