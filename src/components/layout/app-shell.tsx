"use client";

import {
  BarChart3,
  CalendarDays,
  CalendarPlus,
  CreditCard,
  Dumbbell,
  Home,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  Settings,
  Ticket,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { t } from "@/i18n";
import { cn } from "@/lib/format";
import type { Role } from "@/lib/types";
import { Logo } from "./logo";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

/* Меню каждой роли. Порядок совпадает со структурой экранов из ТЗ. */
const NAV: Record<Role, NavItem[]> = {
  client: [
    { href: "/client", label: t.nav.client.home, icon: Home },
    { href: "/client/book", label: t.nav.client.book, icon: CalendarPlus },
    { href: "/client/trainings", label: t.nav.client.trainings, icon: Dumbbell },
    { href: "/client/membership", label: t.nav.client.membership, icon: Ticket },
    { href: "/client/profile", label: t.nav.client.profile, icon: User },
  ],
  trainer: [
    { href: "/trainer", label: t.nav.trainer.dashboard, icon: LayoutDashboard },
    { href: "/trainer/schedule", label: t.nav.trainer.schedule, icon: CalendarDays },
    { href: "/trainer/clients", label: t.nav.trainer.clients, icon: Users },
    { href: "/trainer/finance", label: t.nav.trainer.finance, icon: Wallet },
    { href: "/trainer/memberships", label: t.nav.trainer.memberships, icon: CreditCard },
    { href: "/trainer/stats", label: t.nav.trainer.stats, icon: BarChart3 },
    { href: "/trainer/settings", label: t.nav.trainer.settings, icon: Settings },
  ],
};

/** На телефоне в нижнем меню помещается 5 пунктов; остальное — в «Ещё» */
const MOBILE_LIMIT = 4;

function isActive(pathname: string, href: string) {
  const root = href.split("/").length === 2; // "/client", "/trainer"
  return root ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ role, userName, children }: { role: Role; userName: string; children: ReactNode }) {
  const pathname = usePathname();
  const items = NAV[role];
  const needsMore = items.length > 5;
  const mobileItems = needsMore ? items.slice(0, MOBILE_LIMIT) : items;
  const moreItems = needsMore ? items.slice(MOBILE_LIMIT) : [];
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = moreItems.some((i) => isActive(pathname, i.href));

  return (
    <div className="min-h-dvh lg:pl-64">
      {/* Боковое меню — планшет в горизонтали и компьютер */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-surface lg:flex">
        <div className="px-6 pt-6 pb-8">
          <Logo />
          <p className="mt-2 text-xs text-muted">
            {role === "trainer" ? "Кабинет тренера" : "Кабинет клиента"} · {t.nav.demoBadge}
          </p>
        </div>
        <nav className="flex-1 space-y-1 px-3" aria-label="Основное меню">
          {items.map((item) => (
            <SideLink key={item.href} item={item} active={isActive(pathname, item.href)} />
          ))}
        </nav>
        <div className="border-t border-line p-3">
          <div className="px-3 py-2 text-sm">
            <div className="font-medium">{userName}</div>
            <div className="text-xs text-muted">{role === "trainer" ? "Тренер" : "Клиент"}</div>
          </div>
          <Link
            href="/"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted transition-colors hover:bg-card hover:text-text"
          >
            <LogOut size={18} strokeWidth={1.5} aria-hidden />
            {t.nav.logout}
          </Link>
        </div>
      </aside>

      {/* Верхняя полоса — телефон и планшет */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-bg/85 px-4 backdrop-blur-md lg:hidden">
        <Logo compact />
        <span className="rounded-full border border-line px-2.5 py-0.5 text-[11px] text-muted">{t.nav.demoBadge}</span>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-10 lg:pb-12">
        <div key={pathname} className="animate-fade-in">
          {children}
        </div>
      </main>

      {/* Нижнее меню — телефон и планшет */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
        aria-label="Основное меню"
      >
        <div className="mx-auto flex max-w-xl">
          {mobileItems.map((item) => (
            <BottomLink key={item.href} item={item} active={isActive(pathname, item.href)} />
          ))}
          {needsMore && (
            <button
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] transition-colors",
                moreActive || moreOpen ? "text-text" : "text-muted",
              )}
            >
              <MoreHorizontal size={22} strokeWidth={1.5} aria-hidden />
              {t.nav.trainer.more}
            </button>
          )}
        </div>
      </nav>

      {/* Выезжающее меню «Ещё» */}
      {moreOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setMoreOpen(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="absolute inset-x-0 bottom-0 animate-sheet-up rounded-t-2xl border-t border-line bg-surface p-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
            {moreItems.map((item) => (
              <SideLink
                key={item.href}
                item={item}
                active={isActive(pathname, item.href)}
                onClick={() => setMoreOpen(false)}
              />
            ))}
            <Link
              href="/"
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-muted hover:bg-card hover:text-text"
            >
              <LogOut size={18} strokeWidth={1.5} aria-hidden />
              {t.nav.logout}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

function SideLink({ item, active, onClick }: { item: NavItem; active: boolean; onClick?: () => void }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-200",
        active ? "bg-card text-text" : "text-muted hover:bg-card/60 hover:text-text",
      )}
    >
      <Icon size={18} strokeWidth={1.5} aria-hidden />
      {item.label}
      {active && <span className="steel ml-auto h-1.5 w-1.5 rounded-full" />}
    </Link>
  );
}

function BottomLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex min-w-0 flex-1 flex-col items-center gap-1 py-2.5 text-[11px] transition-colors",
        active ? "text-text" : "text-muted",
      )}
    >
      {active && <span className="steel absolute top-0 h-0.5 w-8 rounded-full" />}
      <Icon size={22} strokeWidth={1.5} aria-hidden />
      <span className="max-w-full truncate px-1">{item.label}</span>
    </Link>
  );
}
