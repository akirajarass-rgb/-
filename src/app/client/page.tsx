import { ArrowRight, CalendarPlus, Clock } from "lucide-react";
import Link from "next/link";
import { SessionRow } from "@/components/schedule/session-row";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { EmptyState, Progress } from "@/components/ui/misc";
import { StatusBadge } from "@/components/ui/status-badge";
import { t } from "@/i18n";
import { endTime, formatDayFull, formatDayMonth } from "@/lib/date";
import { plural } from "@/lib/format";
import { DEMO_CLIENT_ID } from "@/lib/mock/data";
import { activeMembership, getClient, getPlan, upcomingClientBookings } from "@/lib/mock/queries";

export default function ClientHomePage() {
  const me = getClient(DEMO_CLIENT_ID)!;
  const upcoming = upcomingClientBookings(me.id);
  const next = upcoming[0];
  const membership = activeMembership(me.id);
  const left = membership ? membership.sessionsTotal - membership.sessionsUsed : 0;

  return (
    <>
      <header className="mb-6">
        <p className="text-sm text-muted">Добро пожаловать</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{me.firstName}</h1>
      </header>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Ближайшая тренировка */}
        <Card className="lg:col-span-2">
          <CardTitle>Ближайшая тренировка</CardTitle>
          {next ? (
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
                  {next.session.start}
                  <span className="text-muted"> – {endTime(next.session.start, next.session.durationMin)}</span>
                </div>
                <div className="mt-2 text-lg">{next.service.name}</div>
                <div className="mt-1 flex items-center gap-2 text-sm text-muted">
                  <Clock size={15} strokeWidth={1.5} aria-hidden />
                  {formatDayFull(next.session.date)}
                </div>
              </div>
              <StatusBadge status={next.booking.status} />
            </div>
          ) : (
            <EmptyState icon={CalendarPlus} title="Нет предстоящих тренировок" text="Выберите удобное время в расписании." />
          )}
        </Card>

        {/* Абонемент */}
        <Card>
          <CardTitle action={<Link href="/client/membership" className="text-xs text-muted hover:text-text">Подробнее</Link>}>
            Абонемент
          </CardTitle>
          {membership ? (
            <>
              <div className="text-3xl font-semibold tabular-nums">
                {left}
                <span className="text-base font-normal text-muted"> / {membership.sessionsTotal}</span>
              </div>
              <p className="mt-1 text-sm text-muted">
                {plural(left, ["тренировка осталась", "тренировки осталось", "тренировок осталось"])}
              </p>
              <div className="mt-4">
                <Progress value={left} max={membership.sessionsTotal} label="Остаток тренировок" />
              </div>
              <p className="mt-3 text-xs text-muted">
                {getPlan(membership.planId).name} · до {formatDayMonth(membership.expiresAt)}
              </p>
            </>
          ) : (
            <p className="text-sm text-muted">Активного абонемента нет. Его оформит тренер после оплаты.</p>
          )}
        </Card>
      </div>

      <ButtonLink href="/client/book" size="lg" className="mt-4 w-full sm:w-auto">
        <CalendarPlus size={18} strokeWidth={1.75} aria-hidden />
        {t.actions.book}
      </ButtonLink>

      <Card className="mt-6">
        <CardTitle
          action={
            <Link href="/client/trainings" className="inline-flex items-center gap-1 text-xs text-muted hover:text-text">
              Все <ArrowRight size={14} aria-hidden />
            </Link>
          }
        >
          Предстоящие
        </CardTitle>
        {upcoming.length ? (
          upcoming.slice(0, 4).map(({ booking, session, service }) => (
            <SessionRow key={booking.id} session={session} service={service} right={<StatusBadge status={booking.status} />} />
          ))
        ) : (
          <p className="text-sm text-muted">Пока пусто.</p>
        )}
      </Card>
    </>
  );
}
