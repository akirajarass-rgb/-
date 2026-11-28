"use client";

import { Check, CheckCheck, RotateCcw, UserX, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pill, StatusBadge } from "@/components/ui/status-badge";
import { t } from "@/i18n";
import {
  cancelBooking,
  confirmBooking,
  forgiveLateCancel,
  markAttended,
  markNoShow,
  revertMark,
} from "@/lib/domain/rules";
import { sessionStartMs, UPCOMING_STATUSES } from "@/lib/domain/selectors";
import { act, useApp } from "@/lib/store/app-context";
import type { Booking, Session } from "@/lib/types";

/**
 * Кнопки тренера для одной записи. Набор зависит от статуса и времени:
 * до начала — «Подтвердить / Отменить», после начала — «Пришёл / Неявка»,
 * после отметки — «Исправить», для поздней отмены — «Неявка / Простить».
 */
export function BookingActions({ booking, session, showStatus = true }: { booking: Booking; session: Session; showStatus?: boolean }) {
  const { now, nowMs } = useApp();
  const started = sessionStartMs(session) <= nowMs;
  const id = booking.id;

  const badge = showStatus && <StatusBadge status={booking.status} />;

  if (UPCOMING_STATUSES.includes(booking.status) && started) {
    return (
      <>
        <Button size="sm" onClick={() => act((s) => markAttended(s, { bookingId: id }, now), "Посещение отмечено")}>
          <CheckCheck size={16} strokeWidth={1.75} aria-hidden />
          Пришёл
        </Button>
        <Button size="sm" variant="outline" onClick={() => act((s) => markNoShow(s, { bookingId: id }, now), "Отмечена неявка")}>
          <UserX size={16} strokeWidth={1.5} aria-hidden />
          {t.actions.markNoShow}
        </Button>
      </>
    );
  }

  if (UPCOMING_STATUSES.includes(booking.status)) {
    return (
      <>
        {badge}
        {booking.status === "booked" && (
          <Button size="sm" variant="secondary" onClick={() => act((s) => confirmBooking(s, { bookingId: id }), "Запись подтверждена")}>
            <Check size={16} strokeWidth={1.75} aria-hidden />
            {t.actions.confirm}
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          aria-label={t.actions.cancel}
          onClick={() => act((s) => cancelBooking(s, { bookingId: id, by: "trainer" }, now), "Запись отменена")}
        >
          <X size={16} strokeWidth={1.5} aria-hidden />
        </Button>
      </>
    );
  }

  if (booking.status === "cancelled" && booking.lateCancel) {
    return (
      <>
        <Pill>поздняя отмена</Pill>
        <Button size="sm" variant="outline" onClick={() => act((s) => markNoShow(s, { bookingId: id }, now), "Засчитано как неявка")}>
          Засчитать неявку
        </Button>
        <Button size="sm" variant="ghost" onClick={() => act((s) => forgiveLateCancel(s, { bookingId: id }), "Отмена без списания")}>
          Простить
        </Button>
      </>
    );
  }

  if (booking.status === "completed" || booking.status === "no_show") {
    return (
      <>
        {badge}
        {/* Посещение без абонемента: напоминание взять оплату */}
        {booking.status === "completed" && booking.membershipId === null && (
          <Pill className="border border-text/30 text-text">без абонемента</Pill>
        )}
        <Button
          size="sm"
          variant="ghost"
          aria-label="Исправить отметку"
          title="Исправить отметку"
          onClick={() => act((s) => revertMark(s, { bookingId: id }), "Отметка снята, занятие возвращено")}
        >
          <RotateCcw size={15} strokeWidth={1.5} aria-hidden />
        </Button>
      </>
    );
  }

  return <>{badge}</>;
}
