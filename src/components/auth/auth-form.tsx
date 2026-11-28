"use client";

import { Info } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { t } from "@/i18n";

/**
 * Общая форма для входа, регистрации и восстановления пароля.
 * На этапе 1 она не отправляет данные: браузер проверяет обязательные поля
 * и формат почты, а затем показывается подсказка. На этапе 2 сюда подключим Supabase Auth.
 */
export function AuthForm({ title, submitLabel, children, footer }: {
  title: string;
  submitLabel: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const [submitted, setSubmitted] = useState(false);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
      }}
      className="space-y-4"
    >
      <h1 className="text-xl font-semibold">{title}</h1>
      {children}
      <Button type="submit" className="w-full" size="lg">
        {submitLabel}
      </Button>

      {submitted && (
        <div role="status" className="animate-fade-in rounded-xl border border-line bg-card p-3 text-sm">
          <div className="flex gap-2">
            <Info size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-accent" aria-hidden />
            <p className="text-muted">{t.auth.stageNotice}</p>
          </div>
          <div className="mt-3 flex gap-2">
            <Link href="/client" className="text-text underline underline-offset-4">Клиент</Link>
            <span className="text-muted">·</span>
            <Link href="/trainer" className="text-text underline underline-offset-4">Тренер</Link>
          </div>
        </div>
      )}

      {footer && <div className="pt-2 text-center text-sm text-muted">{footer}</div>}
    </form>
  );
}
