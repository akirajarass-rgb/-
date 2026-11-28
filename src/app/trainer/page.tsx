import { CalendarDays, Hourglass, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { SessionRow } from "@/components/schedule/session-row";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { EmptyState, StatTile } from "@/components/ui/misc";
import { Pill } from "@/components/ui/status-badge";
import { t } from "@/i18n";
import { formatDayFull, formatDayMonth } from "@/lib/date";
import { formatKzt } from "@/lib/format";
import { TODAY } from "@/lib/mock/data";
import {
  activeClientsCount,
  expiringMemberships,
  getClient,
  getService,
  incomeSummary,
  monthStats,
  pendingBookings,
  seatsTaken,
  sessionsOn,
} from "@/lib/mock/queries";

export default function TrainerDashboardPage() {
  const today = sessionsOn(TODAY);
  const income = incomeSummary();
  const stats = monthStats();
  const pending = pendingBookings().slice(0, 5);
  const expiring = expiringMemberships();

  return (
    <>
      <header className="mb-6">
        <p className="text-sm text-muted">{formatDayFull(TODAY)}</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Панель управления</h1>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Сегодня" value={today.length} hint="тренировок в расписании" icon={CalendarDays} />
        <StatTile label="Активные клиенты" value={activeClientsCount()} hint="с действующим абонементом" icon={Users} />
        <StatTile label="Доход за месяц" value={formatKzt(income.month)} hint={`сегодня ${formatKzt(income.day)}`} icon={Wallet} />
        <StatTile label="Ждут подтверждения" value={pendingBookings().length} hint={`посещений за месяц: ${stats.visits}`} icon={Hourglass} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardTitle action={<Link href="/trainer/schedule" className="text-xs text-muted hover:text-text">Расписание</Link>}>
            Сегодня
          </CardTitle>
          {today.length ? (
            today.map((s) => {
              const service = getService(s.serviceId);
              return (
                <SessionRow
                  key={s.id}
                  session={s}
                  service={service}
                  showDate={false}
                  meta={service.kind === "group" ? `${seatsTaken(s.id)}/${s.capacity}` : seatsTaken(s.id) ? "занято" : "свободно"}
                  right={<Button variant="outline" size="sm">{t.actions.markAttended}</Button>}
                />
              );
            })
          ) : (
            <EmptyState icon={CalendarDays} title={t.calendar.dayOff} text="Сегодня тренировок нет." />
          )}
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardTitle>Новые записи</CardTitle>
            {pending.length === 0 && <p className="text-sm text-muted">Все записи подтверждены.</p>}
            {pending.map(({ booking, session }) => {
              const c = getClient(booking.clientId)!;
              return (
                <div key={booking.id} className="flex items-center gap-3 border-b border-line/60 py-3 last:border-0">
                  <div className="min-w-0 flex-1 text-sm">
                    <div className="truncate font-medium">{c.firstName} {c.lastName}</div>
                    <div className="truncate text-muted">
                      {getService(session.serviceId).name} · {formatDayMonth(session.date)}, {session.start}
                    </div>
                  </div>
                  <Button size="sm" variant="secondary">{t.actions.confirm}</Button>
                </div>
              );
            })}
          </Card>

          <Card>
            <CardTitle>Абонементы заканчиваются</CardTitle>
            {expiring.length === 0 && <p className="text-sm text-muted">Таких нет.</p>}
            {expiring.map(({ client, membership }) => (
              <Link
                key={client.id}
                href={`/trainer/clients/${client.id}`}
                className="flex items-center justify-between gap-3 border-b border-line/60 py-3 text-sm last:border-0 hover:text-accent"
              >
                <span className="truncate">{client.firstName} {client.lastName}</span>
                <Pill>
                  осталось {membership!.sessionsTotal - membership!.sessionsUsed} · до {formatDayMonth(membership!.expiresAt)}
                </Pill>
              </Link>
            ))}
          </Card>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <ButtonLink href="/trainer/schedule">Создать тренировку</ButtonLink>
        <ButtonLink href="/trainer/finance" variant="secondary">{t.actions.recordPayment}</ButtonLink>
      </div>
    </>
  );
}
