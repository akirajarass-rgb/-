"use client";

/*
  Всплывающие уведомления: «Вы записаны», «Свободных мест нет» и т.п.
  Вызов из любого места: toast("Текст") или toast("Ошибка", "error").
*/
import { CircleAlert, CircleCheck } from "lucide-react";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/format";

interface ToastItem {
  id: number;
  text: string;
  kind: "success" | "error";
}

let items: ToastItem[] = [];
let counter = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function toast(text: string, kind: ToastItem["kind"] = "success") {
  const id = ++counter;
  items = [...items.slice(-2), { id, text, kind }];
  emit();
  setTimeout(() => {
    items = items.filter((t) => t.id !== id);
    emit();
  }, kind === "error" ? 5000 : 3000);
}

const empty: ToastItem[] = [];

export function Toaster() {
  const list = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => items,
    () => empty,
  );

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6"
    >
      {list.map((t) => {
        const Icon = t.kind === "error" ? CircleAlert : CircleCheck;
        return (
          <div
            key={t.id}
            role={t.kind === "error" ? "alert" : "status"}
            className={cn(
              "pointer-events-auto flex max-w-md animate-sheet-up items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-2xl",
              t.kind === "error" ? "border-text/40 bg-card" : "border-line bg-surface",
            )}
          >
            <Icon size={18} strokeWidth={1.75} className={cn("mt-px shrink-0", t.kind === "error" ? "text-text" : "text-accent")} aria-hidden />
            <span>{t.text}</span>
          </div>
        );
      })}
    </div>
  );
}
