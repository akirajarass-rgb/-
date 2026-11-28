"use client";

import { Check, ChevronLeft, Info, User, Users } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { t } from "@/i18n";
import { addDays, dayNumber, endTime, formatDayFull, formatWeekdayShort } from "@/lib/date";
import { bookSession, rescheduleBooking } from "@/lib/domain/rules";
import {
  activeMembership,
  getSession,
  isWorkingDay,
  seatsLeft,
  sessionStartMs,
  sessionsBetween,
  serviceName,
  UPCOMING_STATUSES,
} from "@/lib/domain/selectors";
import { cn } from "@/lib/format";
import { act, useApp } from "@/lib/store/app-context";

type Step = "service" | "time" | "confirm" | "done";

/**
 * Пошаговая запись: направление → дата и время → подтверждение.
 * Режим переноса: /client/book?reschedule=<id записи>
 */
export function BookingFlow() {
  const { st, me, now, nowMs, today } = useApp();
  const clientId = me!.id;

  // Запись, которую переносим (если пришли по ссылке «Перенести»)
  const [moving] = useState(() => {
    const id = new URLSearchParams(window.location.search).get("reschedule");
    const b = st.bookings.find((x) => x.id === id && x.clientId === clientId && UPCOMING_STATUSES.includes(x.status));
    return b ? { booking: b, session: getSession(st, b.sessionId)! } : null;
  });

  const services = st.services.filter((s) => !s.archived);
  const [step, setStep] = useState<Step>(moving ? "time" : "service");
  const [serviceId, setServiceId] = useState<string | null>(moving?.session.serviceId ?? null);
  const [slotId, setSlotId] = useState<string | null>(null);

  const days = useMemo(
    () => Array.from({ length: st.settings.bookingWindowDays + 1 }, (_, i) => addDays(today, i)),
    [today, st.settings.bookingWindowDays],
  );

  // Все будущие тренировки выбранного направления в окне записи
  const slots = useMemo(
    () =>
      sessionsBetween(st, today, days[days.length - 1])
        .filter((s) => s.serviceId === serviceId && !s.cancelled && sessionStartMs(s) > nowMs)
        .map((s) => ({
          session: s,
          left: seatsLeft(st, s),
          mine: st.bookings.some((b) => b.sessionId === s.id && b.clientId === clientId && UPCOMING_STATUSES.includes(b.status)),
        })),
    [st, serviceId, today, days, nowMs, clientId],
  );

  const firstDayWithSlots = slots.find((s) => s.left > 0 && !s.mine)?.session.date;
  const [date, setDate] = useState<string>(firstDayWithSlots ?? today);

  const service = services.find((s) => s.id === serviceId) ?? st.services.find((s) => s.id === serviceId);
  const daySlots = slots.filter((s) => s.session.date === date);
  const chosen = slots.find((s) => s.session.id === slotId)?.session;
  const freeCount = (d: string) => slots.filter((s) => s.session.date === d && s.left > 0 && !s.mine).length;
  const stepIndex = { service: 0, time: 1, confirm: 2, done: 3 }[step];

  const pickService = (id: string) => {
    setServiceId(id);
    setSlotId(null);
    const first = sessionsBetween(st, today, days[days.length - 1]).find(
      (s) => s.serviceId === id && !s.cancelled && sessionStartMs(s) > nowMs && seatsLeft(st, s) > 0,
    );
    setDate(first?.date ?? today);
    setStep("time");
  };

  const submit = () => {
    if (!chosen) return;
    const ok = moving
      ? act((s) => rescheduleBooking(s, { bookingId: moving.booking.id, newSessionId: chosen.id }, now))
      : act((s) => bookSession(s, { clientId, sessionId: chosen.id }, now));
    if (ok) setStep("done");
  };

  return (
    <>
      <PageHeader
        title={moving ? "Перенос записи" : "Запись на тренировку"}
        subtitle={
          moving
            ? `Сейчас: ${serviceName(st, moving.session.serviceId)}, ${formatDayFull(moving.session.date)}, ${moving.session.start}`
            : "Выберите направление, дату и свободное время"
        }
      />

      <div className="space-y-5">
        <ol className="flex gap-2" aria-label="Шаги записи">
          {["Направление", "Время", "Подтверждение"].map((label, i) => (
            <li key={label} className="flex-1">
              <div className={cn("h-1 rounded-full transition-colors duration-300", i <= stepIndex ? "steel" : "bg-line")} />
              <span className={cn("mt-2 block text-xs", i <= stepIndex ? "text-text" : "text-muted")}>{label}</span>
            </li>
          ))}
        </ol>

        {step === "service" && (
          <div className="grid animate-fade-in gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => {
              const Icon = s.kind === "group" ? Users : User;
              return (
                <button
                  key={s.id}
                  onClick={() => pickService(s.id)}
                  className="rounded-2xl border border-line/60 bg-card p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/60"
                >
                  <div className="flex items-center justify-between text-muted">
                    <span className="text-xs">{t.serviceKind[s.kind]}</span>
                    <Icon size={18} strokeWidth={1.5} aria-hidden />
                  </div>
                  <div className="mt-4 text-lg font-medium">{s.name}</div>
                  <p className="mt-1 text-sm text-muted">{s.description}</p>
                  <div className="mt-4 text-xs text-muted">
                    {s.durationMin} мин{s.kind === "group" && ` · до ${s.capacity} человек`}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {step === "time" && service && (
          <div className="animate-fade-in space-y-5">
            <BackButton onClick={() => setStep("service")} label={service.name} />

            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
              {days.map((d) => {
                const working = isWorkingDay(st, d);
                const count = freeCount(d);
                const active = d === date;
                return (
                  <button
                    key={d}
                    disabled={!working}
                    onClick={() => {
                      setDate(d);
                      setSlotId(null);
                    }}
                    aria-pressed={active}
                    aria-label={`${formatDayFull(d)}${count ? `, свободно: ${count}` : ""}`}
                    className={cn(
                      "flex w-14 shrink-0 flex-col items-center rounded-xl border py-2.5 transition-all duration-200",
                      active ? "steel border-transparent text-bg" : "border-line bg-surface hover:border-accent/60",
                      !working && "opacity-35",
                    )}
                  >
                    <span className={cn("text-[11px] uppercase", active ? "text-bg/70" : "text-muted")}>{formatWeekdayShort(d)}</span>
                    <span className="text-lg font-semibold tabular-nums">{dayNumber(d)}</span>
                    <span className={cn("mt-0.5 h-1 w-1 rounded-full", count > 0 ? (active ? "bg-bg" : "bg-accent") : "bg-transparent")} />
                  </button>
                );
              })}
            </div>

            <div>
              <h2 className="mb-3 text-sm text-muted">{formatDayFull(date)}</h2>
              {daySlots.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line p-5 text-sm text-muted">
                  {isWorkingDay(st, date)
                    ? `На этот день нет тренировок по направлению «${service.name}». Выберите другую дату.`
                    : "Выходной день тренера."}
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {daySlots.map(({ session: s, left, mine }) => {
                    const unavailable = left === 0 || mine;
                    const active = s.id === slotId;
                    return (
                      <button
                        key={s.id}
                        disabled={unavailable}
                        onClick={() => setSlotId(s.id)}
                        aria-pressed={active}
                        className={cn(
                          "rounded-xl border p-3 text-left transition-all duration-200",
                          active
                            ? "border-accent bg-card ring-1 ring-accent"
                            : unavailable
                              ? "border-line bg-surface opacity-50"
                              : "border-dashed border-accent/50 bg-surface hover:border-solid hover:bg-card",
                        )}
                      >
                        <div className="font-semibold tabular-nums">
                          {s.start} – {endTime(s.start, s.durationMin)}
                        </div>
                        <div className="mt-1 text-xs text-muted">
                          {mine
                            ? "Вы уже записаны"
                            : left === 0
                              ? t.status.full
                              : service.kind === "group"
                                ? `Свободно ${left} из ${s.capacity}`
                                : t.status.available}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <Button size="lg" className="w-full sm:w-auto" disabled={!chosen} onClick={() => setStep("confirm")}>
              Далее
            </Button>
          </div>
        )}

        {step === "confirm" && service && chosen && (
          <div className="max-w-md animate-fade-in space-y-5">
            <BackButton onClick={() => setStep("time")} label="Изменить время" />
            <Card>
              <div className="text-sm text-muted">{formatDayFull(chosen.date)}</div>
              <div className="mt-1 text-3xl font-semibold tabular-nums">
                {chosen.start} – {endTime(chosen.start, chosen.durationMin)}
              </div>
              <div className="mt-3 text-lg">{service.name}</div>
              <div className="text-sm text-muted">
                {t.serviceKind[service.kind]} · {chosen.durationMin} мин
              </div>
              <p className="mt-4 border-t border-line pt-4 text-xs text-muted">
                Бесплатная отмена — не позднее чем за {st.settings.cancelHours} ч. Тренировка спишется с абонемента после того,
                как тренер отметит посещение.
              </p>
            </Card>
            {!activeMembership(st, clientId, chosen.date) && (
              <p className="flex gap-2 rounded-xl border border-line p-3 text-sm text-muted">
                <Info size={18} strokeWidth={1.5} className="shrink-0 text-accent" aria-hidden />
                На эту дату у вас нет действующего абонемента. Записаться можно, оплату нужно будет внести тренеру.
              </p>
            )}
            <Button size="lg" className="w-full" onClick={submit}>
              {moving ? "Перенести" : t.actions.confirm}
            </Button>
          </div>
        )}

        {step === "done" && service && chosen && (
          <div className="max-w-md animate-fade-in">
            <Card className="text-center">
              <span className="steel mx-auto flex h-14 w-14 items-center justify-center rounded-full text-bg">
                <Check size={28} strokeWidth={2} aria-hidden />
              </span>
              <h2 className="mt-4 text-xl font-semibold">{moving ? "Запись перенесена" : "Вы записаны"}</h2>
              <p className="mt-1 text-sm text-muted">
                {service.name}, {formatDayFull(chosen.date)}, {chosen.start}
              </p>
              {!st.settings.autoConfirm && <p className="mt-3 text-xs text-muted">Тренер подтвердит запись в ближайшее время.</p>}
              <div className="mt-5 flex flex-col gap-2">
                <ButtonLink href="/client/trainings" variant="secondary">
                  Мои тренировки
                </ButtonLink>
                <Link href="/client" className="text-sm text-muted hover:text-text">
                  На главную
                </Link>
              </div>
            </Card>
          </div>
        )}
      </div>
    </>
  );
}

function BackButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} className="inline-flex items-center gap-1 text-sm text-muted transition-colors hover:text-text">
      <ChevronLeft size={18} strokeWidth={1.5} aria-hidden />
      {label}
    </button>
  );
}
