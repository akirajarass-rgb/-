/*
  Типы данных приложения.
  Они повторяют будущие таблицы базы данных, поэтому при переходе
  на Supabase интерфейс менять не придётся.
*/

export type Role = "trainer" | "client";

/** Направление тренировки (таблица services) */
export interface Service {
  id: string;
  name: string;
  description: string;
  durationMin: number;
  /** individual — один клиент, group — несколько */
  kind: "individual" | "group";
  /** Максимум участников (для индивидуальных = 1) */
  capacity: number;
  /** Удалённое направление скрыто, но старые тренировки по нему сохраняются */
  archived?: boolean;
}

/** Статус записи клиента (таблица bookings) */
export type BookingStatus = "booked" | "confirmed" | "completed" | "cancelled" | "no_show";

/** Конкретная тренировка в календаре (таблица sessions) */
export interface Session {
  id: string;
  serviceId: string;
  /** Дата по Алматы, формат YYYY-MM-DD */
  date: string;
  /** Время начала по Алматы, формат HH:MM */
  start: string;
  durationMin: number;
  capacity: number;
  /** Тренировку отменил тренер */
  cancelled?: boolean;
}

export interface Booking {
  id: string;
  sessionId: string;
  clientId: string;
  status: BookingStatus;
  /** Когда создана запись (ISO-время) */
  createdAt: string;
  /** С какого абонемента списано занятие (заполняется при отметке посещения) */
  membershipId?: string | null;
  /** Клиент отменил позже разрешённого срока */
  lateCancel?: boolean;
}

export interface Client {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  registeredAt: string; // YYYY-MM-DD
  /** Комментарий тренера — клиент его никогда не видит */
  trainerNote: string;
}

export interface Trainer {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

/** Тариф (таблица membership_plans) */
export interface MembershipPlan {
  id: string;
  name: string;
  sessions: number;
  priceKzt: number;
  validityDays: number;
  archived?: boolean;
}

/** Абонемент, выданный клиенту (таблица client_memberships) */
export interface ClientMembership {
  id: string;
  clientId: string;
  planId: string;
  startsAt: string;
  expiresAt: string;
  sessionsTotal: number;
  sessionsUsed: number;
}

export type PaymentMethod = "cash" | "card" | "transfer";

export interface Payment {
  id: string;
  clientId: string;
  amountKzt: number;
  date: string;
  method: PaymentMethod;
  comment: string;
  /** Абонемент, выданный по этой оплате */
  membershipId?: string | null;
}

/** Рабочие часы тренера по дням недели: 1 = понедельник … 7 = воскресенье */
export interface WorkingDay {
  weekday: number;
  isWorking: boolean;
  from: string;
  to: string;
}

/** Отдельный выходной: отпуск, праздник */
export interface DayOff {
  date: string;
  reason: string;
}

export interface Settings {
  /** За сколько часов до начала можно отменить бесплатно */
  cancelHours: number;
  /** На сколько дней вперёд открыта запись */
  bookingWindowDays: number;
  /** Подтверждать записи автоматически */
  autoConfirm: boolean;
  /** Списывать тренировку с абонемента при неявке */
  chargeNoShow: boolean;
}

/** Всё состояние приложения. На этапе с базой каждое поле станет таблицей. */
export interface AppState {
  version: 1;
  trainer: Trainer;
  services: Service[];
  sessions: Session[];
  bookings: Booking[];
  clients: Client[];
  plans: MembershipPlan[];
  memberships: ClientMembership[];
  payments: Payment[];
  workingHours: WorkingDay[];
  daysOff: DayOff[];
  settings: Settings;
}

/** Кто вошёл в приложение */
export type CurrentUser = { role: "trainer" } | { role: "client"; clientId: string };
