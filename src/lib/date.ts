/*
  Работа с датами.
  Все даты приложения считаются по времени Алматы (Asia/Almaty, UTC+5).
  Внутри мы храним дату строкой "YYYY-MM-DD" и считаем дни через UTC —
  так часовой пояс устройства пользователя никогда не сдвинет день.
*/

export const TIME_ZONE = "Asia/Almaty";

/** Сегодняшняя дата в Алматы */
export function todayInAlmaty(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function toUtcDate(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

export function addDays(date: string, days: number): string {
  const d = toUtcDate(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** День недели: 1 = понедельник … 7 = воскресенье */
export function weekday(date: string): number {
  const day = toUtcDate(date).getUTCDay();
  return day === 0 ? 7 : day;
}

/** Понедельник той недели, в которую попадает дата */
export function startOfWeek(date: string): string {
  return addDays(date, 1 - weekday(date));
}

export function startOfMonth(date: string): string {
  return `${date.slice(0, 7)}-01`;
}

export function daysInMonth(date: string): number {
  const d = toUtcDate(startOfMonth(date));
  d.setUTCMonth(d.getUTCMonth() + 1, 0);
  return d.getUTCDate();
}

export function addMonths(date: string, months: number): string {
  const d = toUtcDate(startOfMonth(date));
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}

const fmt = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("ru-RU", { timeZone: "UTC", ...options });

/** «28 ноября» */
export function formatDayMonth(date: string): string {
  return fmt({ day: "numeric", month: "long" }).format(toUtcDate(date));
}

/** «Сб, 28 ноября» */
export function formatDayFull(date: string): string {
  const s = fmt({ weekday: "short", day: "numeric", month: "long" }).format(toUtcDate(date));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** «28.11.2026» */
export function formatDateShort(date: string): string {
  return fmt({ day: "2-digit", month: "2-digit", year: "numeric" }).format(toUtcDate(date));
}

/** «Ноябрь 2026» */
export function formatMonthYear(date: string): string {
  const s = fmt({ month: "long", year: "numeric" }).format(toUtcDate(date)).replace(" г.", "");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** «пн» */
export function formatWeekdayShort(date: string): string {
  return fmt({ weekday: "short" }).format(toUtcDate(date));
}

export function dayNumber(date: string): number {
  return toUtcDate(date).getUTCDate();
}

/** Время окончания по началу и длительности: "10:00" + 60 → "11:00" */
export function endTime(start: string, durationMin: number): string {
  const [h, m] = start.split(":").map(Number);
  const total = h * 60 + m + durationMin;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}
