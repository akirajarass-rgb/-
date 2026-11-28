import type { Metadata } from "next";
import { BookingFlow, type BookableDay, type BookableSlot } from "@/components/booking/booking-flow";
import { PageHeader } from "@/components/ui/misc";
import { t } from "@/i18n";
import { addDays } from "@/lib/date";
import { DEMO_CLIENT_ID, services, TODAY } from "@/lib/mock/data";
import { bookingsForSession, isWorkingDay, seatsLeft, sessionsBetween } from "@/lib/mock/queries";

export const metadata: Metadata = { title: t.nav.client.book };

/** Клиент видит расписание на 14 дней вперёд */
const DAYS_AHEAD = 14;

export default function BookPage() {
  const days: BookableDay[] = Array.from({ length: DAYS_AHEAD }, (_, i) => {
    const date = addDays(TODAY, i);
    return { date, isWorking: isWorkingDay(date) };
  });

  const slots: BookableSlot[] = sessionsBetween(TODAY, addDays(TODAY, DAYS_AHEAD - 1)).map((s) => ({
    sessionId: s.id,
    serviceId: s.serviceId,
    date: s.date,
    start: s.start,
    durationMin: s.durationMin,
    capacity: s.capacity,
    seatsLeft: seatsLeft(s),
    alreadyBooked: bookingsForSession(s.id).some((b) => b.clientId === DEMO_CLIENT_ID && b.status !== "cancelled"),
  }));

  return (
    <>
      <PageHeader title="Запись на тренировку" subtitle="Выберите направление, дату и свободное время" />
      <BookingFlow services={services} days={days} slots={slots} />
    </>
  );
}
