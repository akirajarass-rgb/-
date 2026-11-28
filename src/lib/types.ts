/*
  Типы данных приложения.
  Они повторяют будущие таблицы базы данных (этап 2), поэтому
  когда мы заменим тестовые данные на Supabase, интерфейс менять не придётся.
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
}

export interface Booking {
  id: string;
  sessionId: string;
  clientId: string;
  status: BookingStatus;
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

/** Тариф (таблица membership_plans) */
export interface MembershipPlan {
  id: string;
  name: string;
  sessions: number;
  priceKzt: number;
  validityDays: number;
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

export interface Payment {
  id: string;
  clientId: string;
  amountKzt: number;
  date: string;
  method: "cash" | "card" | "transfer";
  comment: string;
}

/** Рабочие часы тренера по дням недели: 1 = понедельник … 7 = воскресенье */
export interface WorkingDay {
  weekday: number;
  isWorking: boolean;
  from: string;
  to: string;
}
