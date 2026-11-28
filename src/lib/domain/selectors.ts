/*
  СЕЛЕКТОРЫ — функции, которые только ЧИТАЮТ данные и ничего не меняют.
  Каждая получает состояние приложения и возвращает нужный срез:
  «записи клиента», «свободные места», «доход за неделю» и т.д.
*/
import { addDays, startOfMonth, startOfWeek, toMinutes, weekday } from "@/lib/date";
import type { AppState, BookingStatus, Session } from "@/lib/types";

/** Статусы, при которых запись занимает место на тренировке */
export const ACTIVE_STATUSES: BookingStatus[] = ["booked", "confirmed", "completed", "no_show"];
/** Статусы записи, которую ещё можно отменить или перенести */
export const UPCOMING_STATUSES: BookingStatus[] = ["booked", "confirmed"];

/** Момент начала тренировки (мс). Время в расписании — по Алматы (UTC+5). */
export function sessionStartMs(s: Pick<Session, "date" | "start">): number {
  return Date.parse(`${s.date}T${s.start}:00+05:00`);
}

export function sessionEndMs(s: Pick<Session, "date" | "start" | "durationMin">): number {
  return sessionStartMs(s) + s.durationMin * 60_000;
}

export const getService = (st: AppState, id: string) => st.services.find((s) => s.id === id);
export const getClient = (st: AppState, id: string) => st.clients.find((c) => c.id === id);
export const getPlan = (st: AppState, id: string) => st.plans.find((p) => p.id === id);
export const getSession = (st: AppState, id: string) => st.sessions.find((s) => s.id === id);

export function clientName(st: AppState, id: string): string {
  const c = getClient(st, id);
  return c ? `${c.firstName} ${c.lastName}` : "Клиент удалён";
}

export function serviceName(st: AppState, id: string): string {
  return getService(st, id)?.name ?? "Направление удалено";
}

const byTime = (a: Session, b: Session) => (a.date + a.start).localeCompare(b.date + b.start);

export function sessionsOn(st: AppState, date: string): Session[] {
  return st.sessions.filter((s) => s.date === date).sort(byTime);
}

export function sessionsBetween(st: AppState, from: string, to: string): Session[] {
  return st.sessions.filter((s) => s.date >= from && s.date <= to).sort(byTime);
}

export function bookingsForSession(st: AppState, sessionId: string) {
  return st.bookings.filter((b) => b.sessionId === sessionId);
}

export function seatsTaken(st: AppState, sessionId: string): number {
  return bookingsForSession(st, sessionId).filter((b) => ACTIVE_STATUSES.includes(b.status)).length;
}

export function seatsLeft(st: AppState, session: Session): number {
  return Math.max(0, session.capacity - seatsTaken(st, session.id));
}

export function isDayOff(st: AppState, date: string): boolean {
  return st.daysOff.some((d) => d.date === date);
}

export function workingDay(st: AppState, date: string) {
  return st.workingHours.find((w) => w.weekday === weekday(date));
}

export function isWorkingDay(st: AppState, date: string): boolean {
  return !!workingDay(st, date)?.isWorking && !isDayOff(st, date);
}

/** Тренировка помещается в рабочие часы этого дня */
export function fitsWorkingHours(st: AppState, date: string, start: string, durationMin: number): boolean {
  const w = workingDay(st, date);
  if (!w || !w.isWorking || isDayOff(st, date)) return false;
  const from = toMinutes(start);
  return from >= toMinutes(w.from) && from + durationMin <= toMinutes(w.to);
}

/** Записи клиента с тренировкой и направлением, по возрастанию времени */
export function clientBookings(st: AppState, clientId: string) {
  return st.bookings
    .filter((b) => b.clientId === clientId)
    .flatMap((b) => {
      const session = getSession(st, b.sessionId);
      return session ? [{ booking: b, session }] : [];
    })
    .sort((a, b) => byTime(a.session, b.session));
}

export function upcomingClientBookings(st: AppState, clientId: string, nowMs: number) {
  return clientBookings(st, clientId).filter(
    (x) => UPCOMING_STATUSES.includes(x.booking.status) && sessionEndMs(x.session) > nowMs,
  );
}

export function pastClientBookings(st: AppState, clientId: string, nowMs: number) {
  return clientBookings(st, clientId)
    .filter((x) => !UPCOMING_STATUSES.includes(x.booking.status) || sessionEndMs(x.session) <= nowMs)
    .reverse();
}

/** Действующий абонемент на дату: не истёк и есть остаток. Берём самый ранний — он сгорит первым. */
export function activeMembership(st: AppState, clientId: string, date: string) {
  return st.memberships
    .filter(
      (m) => m.clientId === clientId && m.startsAt <= date && m.expiresAt >= date && m.sessionsUsed < m.sessionsTotal,
    )
    .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))[0];
}

export function membershipHistory(st: AppState, clientId: string) {
  return st.memberships.filter((m) => m.clientId === clientId).sort((a, b) => b.startsAt.localeCompare(a.startsAt));
}

export function clientPayments(st: AppState, clientId: string) {
  return st.payments.filter((p) => p.clientId === clientId).sort((a, b) => b.date.localeCompare(a.date));
}

/* ---------- Статистика тренера ---------- */

export function incomeBetween(st: AppState, from: string, to: string): number {
  return st.payments.filter((p) => p.date >= from && p.date <= to).reduce((sum, p) => sum + p.amountKzt, 0);
}

export function incomeSummary(st: AppState, today: string) {
  const week = startOfWeek(today);
  return {
    day: incomeBetween(st, today, today),
    week: incomeBetween(st, week, addDays(week, 6)),
    month: incomeBetween(st, startOfMonth(today), addDays(startOfMonth(addDays(startOfMonth(today), 32)), -1)),
  };
}

export function monthStats(st: AppState, today: string) {
  const from = startOfMonth(today);
  const to = addDays(startOfMonth(addDays(from, 32)), -1);
  const list = sessionsBetween(st, from, to).filter((s) => !s.cancelled);
  const ids = new Set(list.map((s) => s.id));
  const monthBookings = st.bookings.filter((b) => ids.has(b.sessionId));
  return {
    sessions: list.filter((s) => s.date <= today && seatsTaken(st, s.id) > 0).length,
    visits: monthBookings.filter((b) => b.status === "completed").length,
    cancellations: monthBookings.filter((b) => b.status === "cancelled").length,
    noShows: monthBookings.filter((b) => b.status === "no_show").length,
  };
}

export function activeClientsCount(st: AppState, today: string): number {
  return st.clients.filter((c) => activeMembership(st, c.id, today)).length;
}

/** Записи, которые ждут подтверждения тренером */
export function pendingBookings(st: AppState, nowMs: number) {
  return st.bookings
    .filter((b) => b.status === "booked")
    .flatMap((b) => {
      const session = getSession(st, b.sessionId);
      return session && sessionStartMs(session) > nowMs ? [{ booking: b, session }] : [];
    })
    .sort((a, b) => byTime(a.session, b.session));
}

/** Прошедшие записи без отметки «пришёл / не пришёл» */
export function unmarkedBookings(st: AppState, nowMs: number) {
  return st.bookings
    .filter((b) => UPCOMING_STATUSES.includes(b.status))
    .flatMap((b) => {
      const session = getSession(st, b.sessionId);
      return session && sessionStartMs(session) <= nowMs ? [{ booking: b, session }] : [];
    })
    .sort((a, b) => byTime(b.session, a.session));
}

/** Поздние отмены, которые тренер может засчитать как неявку */
export function lateCancellations(st: AppState) {
  return st.bookings
    .filter((b) => b.status === "cancelled" && b.lateCancel)
    .flatMap((b) => {
      const session = getSession(st, b.sessionId);
      return session ? [{ booking: b, session }] : [];
    });
}

/** Абонементы, которые скоро закончатся (по сроку или остатку) */
export function expiringMemberships(st: AppState, today: string) {
  return st.clients.flatMap((client) => {
    const m = activeMembership(st, client.id, today);
    return m && (m.expiresAt <= addDays(today, 7) || m.sessionsTotal - m.sessionsUsed <= 1)
      ? [{ client, membership: m }]
      : [];
  });
}

/** Посещения по неделям — для графика на странице статистики */
export function visitsByWeek(st: AppState, today: string, weeks: number) {
  const current = startOfWeek(today);
  return Array.from({ length: weeks }, (_, k) => {
    const from = addDays(current, -7 * (weeks - 1 - k));
    const ids = new Set(sessionsBetween(st, from, addDays(from, 6)).map((s) => s.id));
    const list = st.bookings.filter((b) => ids.has(b.sessionId));
    return {
      weekStart: from,
      visits: list.filter((b) => b.status === "completed").length,
      cancellations: list.filter((b) => b.status === "cancelled").length,
    };
  });
}
