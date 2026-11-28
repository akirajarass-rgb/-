"use client";

import { CalendarCheck, CalendarX2, UserCheck, Users } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/card";
import { InfoRow, PageHeader, StatTile } from "@/components/ui/misc";
import { t } from "@/i18n";
import { formatMonthYear, startOfMonth } from "@/lib/date";
import {
  activeClientsCount,
  bookingsForSession,
  incomeSummary,
  monthStats,
  sessionsBetween,
  visitsByWeek,
} from "@/lib/domain/selectors";
import { formatKzt } from "@/lib/format";
import { useApp } from "@/lib/store/app-context";
import { WeeklyVisitsChart } from "./weekly-visits-chart";

export function StatsView() {
  const { st, today } = useApp();
  const stats = monthStats(st, today);
  const income = incomeSummary(st, today);

  // Посещения по направлениям с начала месяца
  const monthSessions = sessionsBetween(st, startOfMonth(today), today);
  const byService = st.services
    .map((s) => ({
      name: s.name,
      visits: monthSessions
        .filter((x) => x.serviceId === s.id)
        .flatMap((x) => bookingsForSession(st, x.id))
        .filter((b) => b.status === "completed").length,
    }))
    .filter((s) => s.visits > 0)
    .sort((a, b) => b.visits - a.visits);

  return (
    <>
      <PageHeader title={t.nav.trainer.stats} subtitle={formatMonthYear(today)} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Активные клиенты" value={activeClientsCount(st, today)} hint="с действующим абонементом" icon={Users} />
        <StatTile label="Тренировок за месяц" value={stats.sessions} hint="проведено, с участниками" icon={CalendarCheck} />
        <StatTile label="Посещений" value={stats.visits} hint={`неявок: ${stats.noShows}`} icon={UserCheck} />
        <StatTile label="Отмен" value={stats.cancellations} hint="записей клиентов" icon={CalendarX2} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardTitle>Посещения по неделям</CardTitle>
          <WeeklyVisitsChart data={visitsByWeek(st, today, 6)} />
        </Card>
        <div className="space-y-4">
          <Card>
            <CardTitle>Доход</CardTitle>
            <InfoRow label="Сегодня">{formatKzt(income.day)}</InfoRow>
            <InfoRow label="Неделя">{formatKzt(income.week)}</InfoRow>
            <InfoRow label="Месяц">{formatKzt(income.month)}</InfoRow>
          </Card>
          <Card>
            <CardTitle>Направления за месяц</CardTitle>
            {byService.length === 0 && <p className="text-sm text-muted">Посещений пока нет.</p>}
            {byService.map((s) => (
              <InfoRow key={s.name} label={s.name}>
                <span className="tabular-nums">{s.visits}</span>
              </InfoRow>
            ))}
          </Card>
        </div>
      </div>
    </>
  );
}
