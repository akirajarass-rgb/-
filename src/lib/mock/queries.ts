/*
  «Запросы» к тестовым данным.
  Страницы берут данные только через эти функции. На этапе 2 мы перепишем
  их на запросы к Supabase, а сами страницы почти не изменятся.
*/
import { addDays, startOfMonth, startOfWeek } from "@/lib/date";
import type { Booking, BookingStatus, Session } from "@/lib/types";
import {
  bookings,
  clients,
  memberships,
  payments,
  plans,
  services,
  sessions,
  TODAY,
  workingHours,
} from "./data";

/** Брони, которые занимают место (отменённые место не занимают) */
const HOLDS_SEAT: BookingStatus[] = ["booked", "confirmed", "completed", "no_show"];

export const getService = (id: string) => services.find((s) => s.id === id)!;
export const getClient = (id: string) => clients.find((c) => c.id === id);
export const getPlan = (id: string) => plans.find((p) => p.id === id)!;
export const getSession = (id: string) => sessions.find((s) => s.id === id)!;

export function sessionsOn(date: string): Session[] {
  return sessions.filter((s) => s.date === date).sort((a, b) => a.start.localeCompare(b.start));
}

export function sessionsBetween(from: string, to: string): Session[] {
  return sessions
    .filter((s) => s.date >= from && s.date <= to)
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
}

export function bookingsForSession(sessionId: string): Booking[] {
  return bookings.filter((b) => b.sessionId === sessionId);
}

export function seatsTaken(sessionId: string): number {
  return bookingsForSession(sessionId).filter((b) => HOLDS_SEAT.includes(b.status)).length;
}

export function seatsLeft(session: Session): number {
  return Math.max(0, session.capacity - seatsTaken(session.id));
}

export function isWorkingDay(date: string): boolean {
  const wd = new Date(`${date}T00:00:00Z`).getUTCDay() || 7;
  return workingHours.find((w) => w.weekday === wd)?.isWorking ?? false;
}

/** Записи клиента вместе с тренировкой и направлением, по возрастанию даты */
export function clientBookings(clientId: string) {
  return bookings
    .filter((b) => b.clientId === clientId)
    .map((b) => {
      const session = getSession(b.sessionId);
      return { booking: b, session, service: getService(session.serviceId) };
    })
    .sort((a, b) => (a.session.date + a.session.start).localeCompare(b.session.date + b.session.start));
}

export function upcomingClientBookings(clientId: string) {
  return clientBookings(clientId).filter(
    (x) => x.session.date >= TODAY && (x.booking.status === "booked" || x.booking.status === "confirmed"),
  );
}

export function pastClientBookings(clientId: string) {
  return clientBookings(clientId)
    .filter((x) => x.session.date < TODAY || x.booking.status === "cancelled")
    .reverse();
}

export function activeMembership(clientId: string) {
  return memberships
    .filter((m) => m.clientId === clientId && m.expiresAt >= TODAY && m.sessionsUsed < m.sessionsTotal)
    .sort((a, b) => b.startsAt.localeCompare(a.startsAt))[0];
}

export function membershipHistory(clientId: string) {
  return memberships
    .filter((m) => m.clientId === clientId)
    .sort((a, b) => b.startsAt.localeCompare(a.startsAt));
}

export function clientPayments(clientId: string) {
  return payments.filter((p) => p.clientId === clientId);
}

/* ---------- Статистика тренера ---------- */

export function incomeBetween(from: string, to: string): number {
  return payments.filter((p) => p.date >= from && p.date <= to).reduce((sum, p) => sum + p.amountKzt, 0);
}

export function incomeSummary() {
  return {
    day: incomeBetween(TODAY, TODAY),
    week: incomeBetween(startOfWeek(TODAY), addDays(startOfWeek(TODAY), 6)),
    month: incomeBetween(startOfMonth(TODAY), TODAY),
  };
}

export function monthStats(monthStart: string = startOfMonth(TODAY)) {
  const monthEnd = addDays(addDays(monthStart, 31).slice(0, 8) + "01", -1);
  const monthSessions = sessionsBetween(monthStart, monthEnd);
  const ids = new Set(monthSessions.map((s) => s.id));
  const monthBookings = bookings.filter((b) => ids.has(b.sessionId));
  return {
    sessions: monthSessions.filter((s) => seatsTaken(s.id) > 0).length,
    visits: monthBookings.filter((b) => b.status === "completed").length,
    cancellations: monthBookings.filter((b) => b.status === "cancelled").length,
    noShows: monthBookings.filter((b) => b.status === "no_show").length,
  };
}

export function activeClientsCount(): number {
  return clients.filter((c) => activeMembership(c.id)).length;
}

/** Брони, которые ждут подтверждения тренером */
export function pendingBookings() {
  return bookings
    .filter((b) => b.status === "booked")
    .map((b) => ({ booking: b, session: getSession(b.sessionId) }))
    .filter((x) => x.session.date >= TODAY)
    .sort((a, b) => (a.session.date + a.session.start).localeCompare(b.session.date + b.session.start));
}

/** Абонементы, которые скоро закончатся (по сроку или остатку) */
export function expiringMemberships() {
  return clients
    .map((c) => ({ client: c, membership: activeMembership(c.id) }))
    .filter(
      (x) =>
        x.membership &&
        (x.membership.expiresAt <= addDays(TODAY, 7) || x.membership.sessionsTotal - x.membership.sessionsUsed <= 1),
    );
}

/** Посещения по неделям — для графика на странице статистики */
export function visitsByWeek(weeks: number) {
  const result: Array<{ weekStart: string; visits: number; cancellations: number }> = [];
  const current = startOfWeek(TODAY);
  for (let i = weeks - 1; i >= 0; i--) {
    const from = addDays(current, -7 * i);
    const to = addDays(from, 6);
    const ids = new Set(sessionsBetween(from, to).map((s) => s.id));
    const list = bookings.filter((b) => ids.has(b.sessionId));
    result.push({
      weekStart: from,
      visits: list.filter((b) => b.status === "completed").length,
      cancellations: list.filter((b) => b.status === "cancelled").length,
    });
  }
  return result;
}
