"use client";

/*
  Общий «контекст» кабинета: данные, текущее время и кто вошёл.
  Любой компонент внутри кабинета получает всё это одной строкой: const app = useApp();
*/
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "@/components/ui/toast";
import { todayInAlmaty } from "@/lib/date";
import type { AppState, Client, CurrentUser } from "@/lib/types";
import { run } from "./store";

export interface AppContextValue {
  st: AppState;
  user: CurrentUser;
  /** Клиент, если вошёл клиент */
  me: Client | null;
  now: Date;
  nowMs: number;
  today: string;
  /** Выйти и перейти на главную */
  logout: () => void;
}

const Ctx = createContext<AppContextValue | null>(null);

export function AppProvider({ value, children }: { value: Omit<AppContextValue, "now" | "nowMs" | "today">; children: ReactNode }) {
  const now = useNow();
  return (
    <Ctx.Provider value={{ ...value, now, nowMs: now.getTime(), today: todayInAlmaty(now) }}>{children}</Ctx.Provider>
  );
}

export function useApp(): AppContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp можно вызывать только внутри кабинета");
  return v;
}

/** Текущее время, обновляется раз в 30 секунд */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/**
 * Выполнить действие и показать результат уведомлением.
 * Возвращает true, если всё прошло успешно.
 */
export function act(action: (st: AppState) => AppState, successText?: string): boolean {
  const result = run(action);
  if (result.ok) {
    if (successText) toast(successText);
    return true;
  }
  toast(result.error, "error");
  return false;
}
