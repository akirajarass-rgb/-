/*
  ПРАВИЛА ПРИЛОЖЕНИЯ — все действия, которые МЕНЯЮТ данные.

  Каждая функция:
  1) получает текущее состояние и параметры,
  2) проверяет все правила (места, сроки, двойные записи...),
  3) возвращает НОВОЕ состояние или выбрасывает DomainError с понятным текстом.

  Старое состояние никогда не меняется на месте. Поэтому, если проверка не прошла
  на середине действия, данные остаются как были — ничего не сломается «наполовину».
  Эти же правила потом повторятся в базе данных как вторая линия защиты.
*/
import { addDays, todayInAlmaty, toMinutes } from "@/lib/date";
import type {
  AppState,
  Booking,
  Client,
  ClientMembership,
  MembershipPlan,
  Payment,
  PaymentMethod,
  Service,
  Session,
  Settings,
  Trainer,
  WorkingDay,
} from "@/lib/types";
import {
  activeMembership,
  fitsWorkingHours,
  getClient,
  getPlan,
  getService,
  getSession,
  sessionEndMs,
  sessionStartMs,
  seatsTaken,
  UPCOMING_STATUSES,
} from "./selectors";

/** Ошибка бизнес-правила — её текст показываем пользователю как есть */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DomainError";
  }
}

function fail(message: string): never {
  throw new DomainError(message);
}

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

/* ---------- Проверка вводимых данных ---------- */

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[\d\s\-()]{10,18}$/;

function checkDate(v: string, label = "Дата") {
  if (!DATE_RE.test(v) || Number.isNaN(Date.parse(v))) fail(`${label}: неверный формат`);
}
function checkTime(v: string, label = "Время") {
  if (!TIME_RE.test(v)) fail(`${label}: неверный формат, нужно ЧЧ:ММ`);
}
function checkInt(v: number, min: number, max: number, label: string) {
  if (!Number.isInteger(v) || v < min || v > max) fail(`${label}: укажите целое число от ${min} до ${max}`);
}
function checkText(v: string, min: number, max: number, label: string): string {
  const s = v.trim();
  if (s.length < min) fail(min === 1 ? `${label}: поле не заполнено` : `${label}: минимум ${min} символа`);
  if (s.length > max) fail(`${label}: максимум ${max} символов`);
  return s;
}

/* ---------- Запись клиента ---------- */

function updateBooking(st: AppState, id: string, patch: Partial<Booking>): AppState {
  return { ...st, bookings: st.bookings.map((b) => (b.id === id ? { ...b, ...patch } : b)) };
}

function requireBooking(st: AppState, bookingId: string) {
  const booking = st.bookings.find((b) => b.id === bookingId) ?? fail("Запись не найдена");
  const session = getSession(st, booking.sessionId) ?? fail("Тренировка не найдена");
  return { booking, session };
}

/**
 * Записать клиента на тренировку.
 * Защита от двойного бронирования: нельзя записаться дважды на одну тренировку,
 * на две тренировки в одно время и на тренировку без свободных мест.
 */
export function bookSession(st: AppState, args: { clientId: string; sessionId: string; bookingId?: string }, now: Date): AppState {
  const client = getClient(st, args.clientId) ?? fail("Клиент не найден");
  const session = getSession(st, args.sessionId) ?? fail("Тренировка не найдена");
  const today = todayInAlmaty(now);

  if (session.cancelled) fail("Эта тренировка отменена");
  if (sessionStartMs(session) <= now.getTime()) fail("Тренировка уже началась — запись закрыта");
  if (session.date > addDays(today, st.settings.bookingWindowDays))
    fail(`Запись открыта только на ${st.settings.bookingWindowDays} дней вперёд`);

  const mine = st.bookings.filter((b) => b.clientId === client.id && UPCOMING_STATUSES.includes(b.status));
  if (mine.some((b) => b.sessionId === session.id)) fail("Вы уже записаны на эту тренировку");

  // Пересечение по времени с другой записью клиента
  const start = sessionStartMs(session);
  const end = sessionEndMs(session);
  const overlap = mine.find((b) => {
    const other = getSession(st, b.sessionId);
    return other && sessionStartMs(other) < end && sessionEndMs(other) > start;
  });
  if (overlap) fail("У вас уже есть запись на это время");

  if (seatsTaken(st, session.id) >= session.capacity) fail("Свободных мест нет");

  const booking: Booking = {
    id: args.bookingId ?? newId("b"),
    sessionId: session.id,
    clientId: client.id,
    status: st.settings.autoConfirm ? "confirmed" : "booked",
    createdAt: now.toISOString(),
  };
  return { ...st, bookings: [...st.bookings, booking] };
}

/** Поздняя ли сейчас отмена для этой тренировки */
export function isLateCancel(st: AppState, session: Session, now: Date): boolean {
  return sessionStartMs(session) - now.getTime() < st.settings.cancelHours * 3_600_000;
}

/**
 * Отменить запись. Клиент может отменить и поздно — тогда запись помечается
 * как «поздняя отмена», и тренер решает, засчитать ли её как неявку.
 */
export function cancelBooking(st: AppState, args: { bookingId: string; by: "client" | "trainer" }, now: Date): AppState {
  const { booking, session } = requireBooking(st, args.bookingId);
  if (!UPCOMING_STATUSES.includes(booking.status)) fail("Эту запись уже нельзя отменить");
  if (args.by === "client" && sessionStartMs(session) <= now.getTime()) fail("Тренировка уже началась");
  return updateBooking(st, booking.id, {
    status: "cancelled",
    lateCancel: args.by === "client" && isLateCancel(st, session, now),
  });
}

/** Перенос = отмена старой записи + новая запись. Либо всё целиком, либо ничего. */
export function rescheduleBooking(st: AppState, args: { bookingId: string; newSessionId: string }, now: Date): AppState {
  const { booking, session } = requireBooking(st, args.bookingId);
  if (!UPCOMING_STATUSES.includes(booking.status)) fail("Эту запись нельзя перенести");
  if (args.newSessionId === session.id) fail("Выберите другое время");
  if (isLateCancel(st, session, now))
    fail(`Перенос возможен не позднее чем за ${st.settings.cancelHours} ч до начала`);
  const withoutOld = updateBooking(st, booking.id, { status: "cancelled" });
  return bookSession(withoutOld, { clientId: booking.clientId, sessionId: args.newSessionId }, now);
}

export function confirmBooking(st: AppState, args: { bookingId: string }): AppState {
  const { booking } = requireBooking(st, args.bookingId);
  if (booking.status !== "booked") fail("Подтвердить можно только новую запись");
  return updateBooking(st, booking.id, { status: "confirmed" });
}

/** Списать одно занятие с действующего абонемента. Возвращает id абонемента или null. */
function chargeSession(st: AppState, clientId: string, date: string): { st: AppState; membershipId: string | null } {
  const m = activeMembership(st, clientId, date);
  if (!m) return { st, membershipId: null };
  return {
    st: { ...st, memberships: st.memberships.map((x) => (x.id === m.id ? { ...x, sessionsUsed: x.sessionsUsed + 1 } : x)) },
    membershipId: m.id,
  };
}

function refundSession(st: AppState, membershipId: string | null | undefined): AppState {
  if (!membershipId) return st;
  return {
    ...st,
    memberships: st.memberships.map((x) =>
      x.id === membershipId ? { ...x, sessionsUsed: Math.max(0, x.sessionsUsed - 1) } : x,
    ),
  };
}

/**
 * Тренер отмечает, что клиент пришёл.
 * Занятие АВТОМАТИЧЕСКИ списывается с действующего абонемента.
 * Если абонемента нет — посещение всё равно фиксируется, но без списания (membershipId = null).
 */
export function markAttended(st: AppState, args: { bookingId: string }, now: Date): AppState {
  const { booking, session } = requireBooking(st, args.bookingId);
  if (!UPCOMING_STATUSES.includes(booking.status)) fail("Посещение уже отмечено или запись отменена");
  if (sessionStartMs(session) > now.getTime()) fail("Отметить посещение можно после начала тренировки");
  const charged = chargeSession(st, booking.clientId, session.date);
  return updateBooking(charged.st, booking.id, { status: "completed", membershipId: charged.membershipId });
}

/** Неявка. Также применяется к поздней отмене. Списание — по настройке «списывать при неявке». */
export function markNoShow(st: AppState, args: { bookingId: string }, now: Date): AppState {
  const { booking, session } = requireBooking(st, args.bookingId);
  const lateCancelled = booking.status === "cancelled" && booking.lateCancel;
  if (!UPCOMING_STATUSES.includes(booking.status) && !lateCancelled) fail("Для этой записи неявку отметить нельзя");
  if (!lateCancelled && sessionStartMs(session) > now.getTime()) fail("Неявку можно отметить после начала тренировки");
  if (!st.settings.chargeNoShow) return updateBooking(st, booking.id, { status: "no_show", membershipId: null, lateCancel: false });
  const charged = chargeSession(st, booking.clientId, session.date);
  return updateBooking(charged.st, booking.id, { status: "no_show", membershipId: charged.membershipId, lateCancel: false });
}

/** Исправить ошибочную отметку: вернуть запись в «подтверждена» и вернуть занятие на абонемент */
export function revertMark(st: AppState, args: { bookingId: string }): AppState {
  const { booking } = requireBooking(st, args.bookingId);
  if (booking.status !== "completed" && booking.status !== "no_show") fail("Отметки посещения нет");
  return updateBooking(refundSession(st, booking.membershipId), booking.id, { status: "confirmed", membershipId: null });
}

/** Поздняя отмена без списания — тренер прощает клиента */
export function forgiveLateCancel(st: AppState, args: { bookingId: string }): AppState {
  const { booking } = requireBooking(st, args.bookingId);
  if (!(booking.status === "cancelled" && booking.lateCancel)) fail("Это не поздняя отмена");
  return updateBooking(st, booking.id, { lateCancel: false });
}

/* ---------- Расписание ---------- */

export interface NewSessionInput {
  serviceId: string;
  date: string;
  start: string;
  durationMin: number;
  capacity: number;
  /** Сколько раз повторить через неделю (0 = только одна тренировка) */
  repeatWeeks: number;
}

/** Создать тренировку (или серию). Если хоть одна не проходит проверку — не создаётся ни одна. */
export function createSessions(st: AppState, input: NewSessionInput, now: Date): AppState {
  const service = getService(st, input.serviceId) ?? fail("Выберите направление");
  if (service.archived) fail("Это направление удалено");
  checkDate(input.date);
  checkTime(input.start, "Начало");
  checkInt(input.durationMin, 15, 240, "Длительность");
  checkInt(input.repeatWeeks, 0, 12, "Повторы");
  const capacity = service.kind === "individual" ? 1 : input.capacity;
  checkInt(capacity, 1, 50, "Количество мест");

  const created: Session[] = [];
  for (let k = 0; k <= input.repeatWeeks; k++) {
    const draft: Session = {
      id: newId("s"),
      serviceId: service.id,
      date: addDays(input.date, 7 * k),
      start: input.start,
      durationMin: input.durationMin,
      capacity,
    };
    const label = `${draft.date.split("-").reverse().join(".")} ${draft.start}`;
    if (sessionStartMs(draft) <= now.getTime()) fail(`${label}: это время уже прошло`);
    if (!fitsWorkingHours(st, draft.date, draft.start, draft.durationMin))
      fail(`${label}: вне рабочих часов или выходной день`);
    const start = sessionStartMs(draft);
    const end = sessionEndMs(draft);
    const conflict = st.sessions.find(
      (s) => !s.cancelled && s.date === draft.date && sessionStartMs(s) < end && sessionEndMs(s) > start,
    );
    if (conflict) fail(`${label}: пересекается с другой тренировкой в ${conflict.start}`);
    created.push(draft);
  }
  return { ...st, sessions: [...st.sessions, ...created] };
}

/** Тренер отменяет тренировку целиком — все записи на неё отменяются */
export function cancelSession(st: AppState, args: { sessionId: string }, now: Date): AppState {
  const session = getSession(st, args.sessionId) ?? fail("Тренировка не найдена");
  if (session.cancelled) fail("Тренировка уже отменена");
  if (sessionStartMs(session) <= now.getTime()) fail("Нельзя отменить тренировку, которая уже началась");
  return {
    ...st,
    sessions: st.sessions.map((s) => (s.id === session.id ? { ...s, cancelled: true } : s)),
    bookings: st.bookings.map((b) =>
      b.sessionId === session.id && UPCOMING_STATUSES.includes(b.status) ? { ...b, status: "cancelled" } : b,
    ),
  };
}

export function updateWorkingHours(st: AppState, hours: WorkingDay[]): AppState {
  if (hours.length !== 7) fail("Нужно указать все 7 дней недели");
  for (const h of hours) {
    checkTime(h.from, "Начало рабочего дня");
    checkTime(h.to, "Конец рабочего дня");
    if (h.isWorking && toMinutes(h.from) >= toMinutes(h.to)) fail("Начало рабочего дня должно быть раньше конца");
  }
  return { ...st, workingHours: hours };
}

export function addDayOff(st: AppState, args: { date: string; reason: string }, now: Date): AppState {
  checkDate(args.date);
  if (args.date < todayInAlmaty(now)) fail("Дата уже прошла");
  if (st.daysOff.some((d) => d.date === args.date)) fail("Этот день уже отмечен выходным");
  const busy = st.sessions.some(
    (s) => s.date === args.date && !s.cancelled && seatsTaken(st, s.id) > 0,
  );
  if (busy) fail("На этот день есть записи клиентов — сначала отмените тренировки");
  return {
    ...st,
    daysOff: [...st.daysOff, { date: args.date, reason: args.reason.trim().slice(0, 60) }].sort((a, b) =>
      a.date.localeCompare(b.date),
    ),
    // Пустые тренировки в этот день отменяем автоматически
    sessions: st.sessions.map((s) => (s.date === args.date ? { ...s, cancelled: true } : s)),
  };
}

export function removeDayOff(st: AppState, args: { date: string }): AppState {
  return { ...st, daysOff: st.daysOff.filter((d) => d.date !== args.date) };
}

export function updateSettings(st: AppState, s: Settings): AppState {
  checkInt(s.cancelHours, 0, 72, "Срок бесплатной отмены");
  checkInt(s.bookingWindowDays, 1, 60, "Запись вперёд");
  return { ...st, settings: s };
}

/* ---------- Направления ---------- */

export function saveService(st: AppState, input: Omit<Service, "id" | "archived"> & { id?: string }): AppState {
  const name = checkText(input.name, 2, 60, "Название");
  const description = input.description.trim().slice(0, 200);
  checkInt(input.durationMin, 15, 240, "Длительность");
  const capacity = input.kind === "individual" ? 1 : input.capacity;
  checkInt(capacity, 1, 50, "Количество мест");
  if (st.services.some((s) => !s.archived && s.id !== input.id && s.name.toLowerCase() === name.toLowerCase()))
    fail("Направление с таким названием уже есть");
  const service: Service = { id: input.id ?? newId("srv"), name, description, durationMin: input.durationMin, kind: input.kind, capacity };
  return input.id
    ? { ...st, services: st.services.map((s) => (s.id === input.id ? { ...s, ...service } : s)) }
    : { ...st, services: [...st.services, service] };
}

/** Удаление направления: оно скрывается, история тренировок сохраняется */
export function archiveService(st: AppState, args: { id: string }, now: Date): AppState {
  if (!getService(st, args.id)) fail("Направление не найдено");
  const future = st.sessions.some(
    (s) => s.serviceId === args.id && !s.cancelled && sessionStartMs(s) > now.getTime() && seatsTaken(st, s.id) > 0,
  );
  if (future) fail("По направлению есть будущие записи клиентов — сначала отмените эти тренировки");
  return {
    ...st,
    services: st.services.map((s) => (s.id === args.id ? { ...s, archived: true } : s)),
    sessions: st.sessions.map((s) =>
      s.serviceId === args.id && sessionStartMs(s) > now.getTime() ? { ...s, cancelled: true } : s,
    ),
  };
}

/* ---------- Тарифы, абонементы, оплаты ---------- */

export function savePlan(st: AppState, input: Omit<MembershipPlan, "id" | "archived"> & { id?: string }): AppState {
  const name = checkText(input.name, 2, 60, "Название");
  checkInt(input.sessions, 1, 100, "Количество тренировок");
  checkInt(input.priceKzt, 0, 10_000_000, "Стоимость");
  checkInt(input.validityDays, 1, 365, "Срок действия");
  const plan: MembershipPlan = { id: input.id ?? newId("plan"), name, sessions: input.sessions, priceKzt: input.priceKzt, validityDays: input.validityDays };
  return input.id
    ? { ...st, plans: st.plans.map((p) => (p.id === input.id ? { ...p, ...plan } : p)) }
    : { ...st, plans: [...st.plans, plan] };
}

export function archivePlan(st: AppState, args: { id: string }): AppState {
  return { ...st, plans: st.plans.map((p) => (p.id === args.id ? { ...p, archived: true } : p)) };
}

export interface PaymentInput {
  clientId: string;
  /** Тариф, по которому выдать абонемент. null — оплата без абонемента */
  planId: string | null;
  amountKzt: number;
  date: string;
  method: PaymentMethod;
  comment: string;
}

/** Тренер вручную фиксирует оплату. Если выбран тариф — клиенту сразу выдаётся абонемент. */
export function recordPayment(st: AppState, input: PaymentInput): AppState {
  if (!getClient(st, input.clientId)) fail("Выберите клиента");
  checkInt(input.amountKzt, 1, 10_000_000, "Сумма");
  checkDate(input.date);
  if (!["cash", "card", "transfer"].includes(input.method)) fail("Выберите способ оплаты");

  let membership: ClientMembership | null = null;
  if (input.planId) {
    const plan = getPlan(st, input.planId) ?? fail("Тариф не найден");
    membership = {
      id: newId("m"),
      clientId: input.clientId,
      planId: plan.id,
      startsAt: input.date,
      expiresAt: addDays(input.date, plan.validityDays),
      sessionsTotal: plan.sessions,
      sessionsUsed: 0,
    };
  }
  const payment: Payment = {
    id: newId("pay"),
    clientId: input.clientId,
    amountKzt: input.amountKzt,
    date: input.date,
    method: input.method,
    comment: input.comment.trim().slice(0, 200) || (input.planId ? getPlan(st, input.planId)!.name : "Оплата"),
    membershipId: membership?.id ?? null,
  };
  return {
    ...st,
    payments: [...st.payments, payment],
    memberships: membership ? [...st.memberships, membership] : st.memberships,
  };
}

/** Удалить ошибочную оплату. Выданный по ней абонемент удаляется, если с него ещё ничего не списано. */
export function deletePayment(st: AppState, args: { id: string }): AppState {
  const p = st.payments.find((x) => x.id === args.id) ?? fail("Оплата не найдена");
  const m = p.membershipId ? st.memberships.find((x) => x.id === p.membershipId) : undefined;
  if (m && m.sessionsUsed > 0) fail("По абонементу из этой оплаты уже списаны тренировки — удалить нельзя");
  return {
    ...st,
    payments: st.payments.filter((x) => x.id !== p.id),
    memberships: m ? st.memberships.filter((x) => x.id !== m.id) : st.memberships,
  };
}

/* ---------- Люди ---------- */

export interface ProfileInput {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
}

function checkProfile(st: AppState, input: ProfileInput, selfId?: string): ProfileInput {
  const firstName = checkText(input.firstName, 1, 40, "Имя");
  const lastName = checkText(input.lastName, 1, 40, "Фамилия");
  const phone = input.phone.trim();
  if (!PHONE_RE.test(phone)) fail("Телефон: неверный формат, пример +7 700 000 00 00");
  const email = input.email.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) fail("Электронная почта: неверный формат");
  if (email === st.trainer.email.toLowerCase() || st.clients.some((c) => c.id !== selfId && c.email.toLowerCase() === email))
    fail("Эта почта уже зарегистрирована");
  return { firstName, lastName, phone, email };
}

/** Регистрация нового клиента */
export function registerClient(st: AppState, input: ProfileInput & { id: string }, now: Date): AppState {
  const profile = checkProfile(st, input);
  const client: Client = { id: input.id, ...profile, registeredAt: todayInAlmaty(now), trainerNote: "" };
  return { ...st, clients: [...st.clients, client] };
}

export function updateClientProfile(st: AppState, args: { clientId: string } & ProfileInput): AppState {
  if (!getClient(st, args.clientId)) fail("Клиент не найден");
  const profile = checkProfile(st, args, args.clientId);
  return { ...st, clients: st.clients.map((c) => (c.id === args.clientId ? { ...c, ...profile } : c)) };
}

export function updateTrainerNote(st: AppState, args: { clientId: string; note: string }): AppState {
  if (!getClient(st, args.clientId)) fail("Клиент не найден");
  const note = args.note.slice(0, 2000);
  return { ...st, clients: st.clients.map((c) => (c.id === args.clientId ? { ...c, trainerNote: note } : c)) };
}

export function updateTrainer(st: AppState, t: Trainer): AppState {
  const firstName = checkText(t.firstName, 1, 40, "Имя");
  const lastName = checkText(t.lastName, 1, 40, "Фамилия");
  if (!PHONE_RE.test(t.phone.trim())) fail("Телефон: неверный формат");
  return { ...st, trainer: { ...st.trainer, firstName, lastName, phone: t.phone.trim() } };
}
