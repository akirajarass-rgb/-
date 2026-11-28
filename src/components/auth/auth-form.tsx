"use client";

import { Info } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { t } from "@/i18n";
import { newId, registerClient } from "@/lib/domain/rules";
import { getState, run, signIn, useAppState } from "@/lib/store/store";
import type { CurrentUser } from "@/lib/types";

/*
  ДЕМО-АВТОРИЗАЦИЯ.
  Пока нет сервера, пароль не проверяется и нигде не сохраняется (хранить пароли
  в браузере небезопасно). Вход определяет только роль: по почте находим тренера или клиента.
*/

function homeFor(user: CurrentUser) {
  return user.role === "trainer" ? "/trainer" : "/client";
}

/** Куда вернуться после входа: ?next=/client/book, но только если адрес подходит роли */
function nextUrl(user: CurrentUser): string {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith(homeFor(user)) ? next : homeFor(user);
}

function DemoNotice({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-2 rounded-xl border border-line bg-card p-3 text-xs text-muted">
      <Info size={16} strokeWidth={1.5} className="mt-px shrink-0 text-accent" aria-hidden />
      <p>{children}</p>
    </div>
  );
}

function ErrorText({ text }: { text: string | null }) {
  return text ? (
    <p role="alert" className="animate-fade-in rounded-xl border border-text/30 bg-card px-3 py-2 text-sm">
      {text}
    </p>
  ) : null;
}

export function LoginForm() {
  const router = useRouter();
  const st = useAppState();
  const [error, setError] = useState<string | null>(null);
  const [demoClient, setDemoClient] = useState("c1");

  const enter = (user: CurrentUser) => {
    signIn(user);
    router.push(nextUrl(user));
  };

  return (
    <div className="space-y-5">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const email = String(new FormData(e.currentTarget).get("email")).trim().toLowerCase();
          const data = getState();
          if (email === data.trainer.email.toLowerCase()) return enter({ role: "trainer" });
          const client = data.clients.find((c) => c.email.toLowerCase() === email);
          if (client) return enter({ role: "client", clientId: client.id });
          setError("Пользователь с такой почтой не найден. Проверьте адрес или зарегистрируйтесь.");
        }}
      >
        <h1 className="text-xl font-semibold">{t.auth.login}</h1>
        <Field label={t.auth.email}>
          <Input type="email" name="email" autoComplete="email" required placeholder="name@example.com" onChange={() => setError(null)} />
        </Field>
        <Field label={t.auth.password}>
          <Input type="password" name="password" autoComplete="current-password" required />
        </Field>
        <ErrorText text={error} />
        <Button type="submit" className="w-full" size="lg">
          {t.auth.submitLogin}
        </Button>
        <div className="flex justify-between text-sm">
          <Link href="/register" className="text-muted hover:text-text">{t.auth.register}</Link>
          <Link href="/reset-password" className="text-muted hover:text-text">{t.auth.forgot}</Link>
        </div>
      </form>

      <div className="space-y-3 border-t border-line pt-5">
        <p className="text-sm font-medium">Быстрый вход в демо</p>
        <Button variant="outline" className="w-full" onClick={() => enter({ role: "trainer" })}>
          Войти как тренер
        </Button>
        <div className="flex gap-2">
          <Select value={demoClient} onChange={(e) => setDemoClient(e.target.value)} aria-label="Тестовый клиент" className="flex-1">
            {(st?.clients ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.firstName} {c.lastName}
              </option>
            ))}
          </Select>
          <Button variant="outline" onClick={() => enter({ role: "client", clientId: demoClient })}>
            Клиент
          </Button>
        </div>
        <DemoNotice>
          Демо-режим: пароль не проверяется. Почта тренера — trainer@example.com, клиентов — client1@example.com … client8@example.com.
        </DemoNotice>
      </div>
    </div>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const id = newId("c");
        const result = run((st) =>
          registerClient(
            st,
            {
              id,
              firstName: String(f.get("firstName")),
              lastName: String(f.get("lastName")),
              phone: String(f.get("phone")),
              email: String(f.get("email")),
            },
            new Date(),
          ),
        );
        if (!result.ok) return setError(result.error);
        signIn({ role: "client", clientId: id });
        router.push("/client");
      }}
      onChange={() => setError(null)}
    >
      <h1 className="text-xl font-semibold">{t.auth.register}</h1>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t.auth.firstName}>
          <Input name="firstName" autoComplete="given-name" required maxLength={40} />
        </Field>
        <Field label={t.auth.lastName}>
          <Input name="lastName" autoComplete="family-name" required maxLength={40} />
        </Field>
      </div>
      <Field label={t.auth.phone}>
        <Input type="tel" name="phone" autoComplete="tel" required placeholder="+7 700 000 00 00" />
      </Field>
      <Field label={t.auth.email}>
        <Input type="email" name="email" autoComplete="email" required placeholder="name@example.com" />
      </Field>
      <Field label={t.auth.password} hint="Минимум 8 символов">
        <Input type="password" name="password" autoComplete="new-password" required minLength={8} />
      </Field>
      <ErrorText text={error} />
      <Button type="submit" className="w-full" size="lg">
        {t.auth.submitRegister}
      </Button>
      <DemoNotice>Демо-режим: аккаунт сохранится только в этом браузере, пароль не сохраняется.</DemoNotice>
      <p className="text-center text-sm text-muted">
        {t.auth.haveAccount}{" "}
        <Link href="/login" className="text-text underline underline-offset-4">{t.auth.submitLogin}</Link>
      </p>
    </form>
  );
}

export function ResetForm() {
  const [sent, setSent] = useState(false);
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
      }}
    >
      <h1 className="text-xl font-semibold">{t.auth.reset}</h1>
      <p className="text-sm text-muted">Укажите почту — мы отправим ссылку для создания нового пароля.</p>
      <Field label={t.auth.email}>
        <Input type="email" name="email" autoComplete="email" required placeholder="name@example.com" />
      </Field>
      <Button type="submit" className="w-full" size="lg">
        {t.auth.submitReset}
      </Button>
      {sent && (
        <DemoNotice>
          Отправка писем заработает после подключения сервера. В демо-режиме пароль не проверяется — просто войдите по почте.
        </DemoNotice>
      )}
      <p className="text-center text-sm">
        <Link href="/login" className="text-text underline underline-offset-4">{t.actions.back}</Link>
      </p>
    </form>
  );
}
