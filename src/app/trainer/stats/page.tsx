import { CalendarCheck, CalendarX2, UserCheck, Users } from "lucide-react";
import type { Metadata } from "next";
import { WeeklyVisitsChart } from "@/components/stats/weekly-visits-chart";
import { Card, CardTitle } from "@/components/ui/card";
import { InfoRow, PageHeader, StatTile } from "@/components/ui/misc";
import { t } from "@/i18n";
import { formatMonthYear } from "@/lib/date";
import { formatKzt } from "@/lib/format";
import { services, TODAY } from "@/lib/mock/data";
import { activeClientsCount, incomeSummary, monthStats, sessionsBetween, visitsByWeek, bookingsForSession } from "@/lib/mock/queries";
import { startOfMonth } from "@/lib/date";

export const metadata: Metadata = { title: t.nav.trainer.stats };

export default function StatsPage() {
  const stats = monthStats();
  const income = incomeSummary();
  const weeks = visitsByWeek(6);

  // Посещения по направлениям за месяц
  const monthSessions = sessionsBetween(startOfMonth(TODAY), TODAY);
  const byService = services
    .map((s) => ({
      name: s.name,
      visits: monthSessions
        .filter((x) => x.serviceId === s.id)
        .flatMap((x) => bookingsForSession(x.id))
        .filter((b) => b.status === "completed").length,
    }))
    .sort((a, b) => b.visits - a.visits);

  return (
    <>
      <PageHeader title={t.nav.trainer.stats} subtitle={formatMonthYear(TODAY)} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Активные клиенты" value={activeClientsCount()} icon={Users} />
        <StatTile label="Тренировок за месяц" value={stats.sessions} hint="с хотя бы одной записью" icon={CalendarCheck} />
        <StatTile label="Посещений" value={stats.visits} hint={`неявок: ${stats.noShows}`} icon={UserCheck} />
        <StatTile label="Отмен" value={stats.cancellations} icon={CalendarX2} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardTitle>Посещения по неделям</CardTitle>
          <WeeklyVisitsChart data={weeks} />
        </Card>
        <div className="space-y-4">
          <Card>
            <CardTitle>Доход</CardTitle>
            <InfoRow label="Сегодня">{formatKzt(income.day)}</InfoRow>
            <InfoRow label="Неделя">{formatKzt(income.week)}</InfoRow>
            <InfoRow label="Месяц">{formatKzt(income.month)}</InfoRow>
          </Card>
          <Card>
            <CardTitle>Направления</CardTitle>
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
