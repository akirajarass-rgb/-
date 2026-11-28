import type { Metadata } from "next";
import { TrainerCalendar, type CalendarSession } from "@/components/schedule/trainer-calendar";
import { PageHeader } from "@/components/ui/misc";
import { t } from "@/i18n";
import { services, sessions, TODAY, workingHours } from "@/lib/mock/data";
import { bookingsForSession, getClient, getService } from "@/lib/mock/queries";

export const metadata: Metadata = { title: t.nav.trainer.schedule };

export default function SchedulePage() {
  // Сервер заранее собирает всё, что нужно календарю, и передаёт его в браузер одним списком
  const items: CalendarSession[] = sessions.map((s) => {
    const service = getService(s.serviceId);
    return {
      id: s.id,
      date: s.date,
      start: s.start,
      durationMin: s.durationMin,
      capacity: s.capacity,
      serviceName: service.name,
      kind: service.kind,
      participants: bookingsForSession(s.id).map((b) => {
        const c = getClient(b.clientId)!;
        return { name: `${c.firstName} ${c.lastName}`, status: b.status };
      }),
    };
  });

  return (
    <>
      <PageHeader title={t.nav.trainer.schedule} subtitle="Время указано по Алматы (UTC+5)" />
      <TrainerCalendar
        today={TODAY}
        sessions={items}
        services={services}
        workingWeekdays={workingHours.filter((w) => w.isWorking).map((w) => w.weekday)}
      />
    </>
  );
}
