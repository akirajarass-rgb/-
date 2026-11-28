import { ArrowRight, CalendarCheck, ShieldCheck, Ticket } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { ButtonLink } from "@/components/ui/button";
import { t } from "@/i18n";

/** Стартовая страница: вход и ссылки на демо-кабинеты */
export default function HomePage() {
  const features = [
    { icon: CalendarCheck, title: "Запись в пару касаний", text: "Направление, дата, свободное время — и готово." },
    { icon: Ticket, title: "Абонемент всегда под рукой", text: "Остаток тренировок и срок действия в реальном времени." },
    { icon: ShieldCheck, title: "Без двойных записей", text: "Система не даст занять одно место дважды." },
  ];

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      {/* Мягкое «стальное» свечение на фоне */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full opacity-[0.07] blur-3xl steel"
      />

      <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Logo />
        <ButtonLink href="/login" variant="outline" size="sm">
          {t.auth.submitLogin}
        </ButtonLink>
      </header>

      <main className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-12 sm:px-6">
        <div className="max-w-2xl animate-fade-in">
          <p className="text-xs tracking-[0.3em] text-muted uppercase">Персональный тренер · Алматы</p>
          <h1 className="mt-4 text-4xl leading-[1.05] font-semibold tracking-tight sm:text-6xl">
            Тренировки <span className="steel-text">без лишнего</span>
          </h1>
          <p className="mt-5 max-w-lg text-base text-muted sm:text-lg">{t.app.tagline}.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/register" size="lg">
              {t.auth.submitRegister}
              <ArrowRight size={18} strokeWidth={1.75} aria-hidden />
            </ButtonLink>
            <ButtonLink href="/login" size="lg" variant="secondary">
              У меня есть аккаунт
            </ButtonLink>
          </div>
        </div>

        <div className="mt-16 grid gap-3 sm:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-line/60 bg-surface p-5">
              <Icon size={22} strokeWidth={1.5} className="text-accent" aria-hidden />
              <h2 className="mt-4 font-medium">{title}</h2>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-2xl border border-dashed border-line p-5">
          <p className="text-sm text-muted">
            Демо-режим: данные хранятся только в этом браузере. Можно войти как тренер или как любой тестовый клиент
            и пройти весь путь — от записи до списания тренировки с абонемента.
          </p>
          <div className="mt-3">
            <ButtonLink href="/login" variant="outline" size="sm">
              Открыть демо
            </ButtonLink>
          </div>
        </div>
      </main>
    </div>
  );
}
