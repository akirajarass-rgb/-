"use client";

import { CalendarDays, Hourglass, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { SessionRow } from "@/components/schedule/session-row";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { EmptyState, StatTile } from "@/components/ui/misc";
import { Pill } from "@/components/ui/status-badge";
import { t } from "@/i18n";
import { formatDayFull, formatDayMonth } from "@/lib/date";
import { formatKzt } from "@/lib/format";
import {
  activeClientsCount,
  clientName,
  expiringMemberships,
  incomeSummary,
  lateCancellations,
  monthStats,
  pendingBookings,
  serviceName,
  sessionsOn,
  unmarkedBookings,
} from "@/lib/domain/selectors";
import { useApp } from "@/lib/store/app-context";
import { BookingActions } from "./booking-actions";
import { SessionCard } from "./session-card";

export function TrainerDashboard() {
  const { st, nowMs, today } = useApp();
  const todaySessions = sessionsOn(st, today).filter((s) => !s.cancelled);
  const income = incomeSummary(st, today);
  const stats = monthStats(st, today);
  const pending = pendingBookings(st, nowMs);
  const unmarked = unmarkedBookings(st, nowMs).filter((x) => x.session.date !== today);
  const late = lateCancellations(st);
  const expiring = expiringMemberships(st, today);

  // Список «нужно ваше действие»: неотмеченные прошлые записи и поздние отмены
  const todo = [...unmarked, ...late];

  return (
    <>
      <header className="mb-6">
        <p className="text-sm text-muted">{formatDayFull(today)}</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Панель управления</h1>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Сегодня" value={todaySessions.length} hint="тренировок в расписании" icon={CalendarDays} />
        <StatTile label="Активные клиенты" value={activeClientsCount(st, today)} hint="с действующим абонементом" icon={Users} />
        <StatTile label="Доход за месяц" value={formatKzt(income.month)} hint={`сегодня ${formatKzt(income.day)}`} icon={Wallet} />
        <StatTile label="Ждут подтверждения" value={pending.length} hint={`посещений за месяц: ${stats.visits}`} icon={Hourglass} />
      </div>

      {todo.length > 0 && (
        <Card className="mt-4 border-accent/40">
          <CardTitle>Требуют отметки · {todo.length}</CardTitle>
          {todo.slice(0, 8).map(({ booking, session }) => (
            <SessionRow
              key={booking.id}
              session={session}
              title={clientName(st, booking.clientId)}
              meta={serviceName(st, session.serviceId)}
              right={<BookingActions booking={booking} session={session} showStatus={false} />}
            />
          ))}
          {todo.length > 8 && <p className="pt-2 text-xs text-muted">и ещё {todo.length - 8} — в расписании</p>}
        </Card>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-5">
        <section className="space-y-3 lg:col-span-3" aria-label="Тренировки сегодня">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold tracking-wide text-muted uppercase">Сегодня</h2>
            <Link href="/trainer/schedule" className="text-xs text-muted hover:text-text">
              Расписание
            </Link>
          </div>
          {todaySessions.length ? (
            todaySessions.map((s) => <SessionCard key={s.id} session={s} />)
          ) : (
            <EmptyState icon={CalendarDays} title="Сегодня тренировок нет" />
          )}
        </section>

        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardTitle>Новые записи · {pending.length}</CardTitle>
            {pending.length === 0 && <p className="text-sm text-muted">Все записи подтверждены.</p>}
            {pending.slice(0, 6).map(({ booking, session }) => (
              <div key={booking.id} className="flex flex-wrap items-center gap-3 border-b border-line/60 py-3 last:border-0">
                <div className="min-w-0 flex-1 text-sm">
                  <div className="truncate font-medium">{clientName(st, booking.clientId)}</div>
                  <div className="truncate text-muted">
                    {serviceName(st, session.serviceId)} · {formatDayMonth(session.date)}, {session.start}
                  </div>
                </div>
                <div className="flex gap-1">
                  <BookingActions booking={booking} session={session} showStatus={false} />
                </div>
              </div>
            ))}
            {pending.length > 6 && <p className="pt-2 text-xs text-muted">и ещё {pending.length - 6}</p>}
          </Card>

          <Card>
            <CardTitle>Абонементы заканчиваются</CardTitle>
            {expiring.length === 0 && <p className="text-sm text-muted">Таких нет.</p>}
            {expiring.map(({ client, membership }) => (
              <Link
                key={client.id}
                href={`/trainer/clients/view?id=${client.id}`}
                className="flex items-center justify-between gap-3 border-b border-line/60 py-3 text-sm last:border-0 hover:text-accent"
              >
                <span className="truncate">
                  {client.firstName} {client.lastName}
                </span>
                <Pill>
                  осталось {membership.sessionsTotal - membership.sessionsUsed} · до {formatDayMonth(membership.expiresAt)}
                </Pill>
              </Link>
            ))}
          </Card>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <ButtonLink href="/trainer/schedule?new=1">Создать тренировку</ButtonLink>
        <ButtonLink href="/trainer/finance?new=1" variant="secondary">
          {t.actions.recordPayment}
        </ButtonLink>
      </div>
    </>
  );
}
