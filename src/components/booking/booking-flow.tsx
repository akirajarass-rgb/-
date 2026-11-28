"use client";

import { Check, ChevronLeft, Users, User } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { t } from "@/i18n";
import { dayNumber, endTime, formatDayFull, formatWeekdayShort } from "@/lib/date";
import { cn } from "@/lib/format";
import type { Service } from "@/lib/types";

/** Готовые к показу данные о тренировке (сервер считает их заранее) */
export interface BookableSlot {
  sessionId: string;
  serviceId: string;
  date: string;
  start: string;
  durationMin: number;
  capacity: number;
  seatsLeft: number;
  /** Клиент уже записан — повторно записаться нельзя */
  alreadyBooked: boolean;
}

export interface BookableDay {
  date: string;
  isWorking: boolean;
}

type Step = "service" | "time" | "confirm" | "done";

/**
 * Пошаговая запись: направление → дата и время → подтверждение.
 * На этапе 1 запись не сохраняется. На этапе 4 кнопка «Подтвердить»
 * будет вызывать серверную функцию бронирования с защитой от двойной записи.
 */
export function BookingFlow({ services, days, slots }: { services: Service[]; days: BookableDay[]; slots: BookableSlot[] }) {
  const [step, setStep] = useState<Step>("service");
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [date, setDate] = useState<string>(days.find((d) => d.isWorking)?.date ?? days[0].date);
  const [slotId, setSlotId] = useState<string | null>(null);

  const service = services.find((s) => s.id === serviceId);
  const serviceSlots = useMemo(() => slots.filter((s) => s.serviceId === serviceId), [slots, serviceId]);
  const daySlots = serviceSlots.filter((s) => s.date === date);
  const slot = slots.find((s) => s.sessionId === slotId);
  const countByDay = (d: string) => serviceSlots.filter((s) => s.date === d && s.seatsLeft > 0 && !s.alreadyBooked).length;

  const stepIndex = { service: 0, time: 1, confirm: 2, done: 3 }[step];

  return (
    <div className="space-y-5">
      {/* Индикатор шагов */}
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
                onClick={() => {
                  setServiceId(s.id);
                  setSlotId(null);
                  setStep("time");
                }}
                className="group rounded-2xl border border-line/60 bg-card p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/60"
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

          {/* Лента дат на 2 недели */}
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            {days.map((d) => {
              const count = countByDay(d.date);
              const active = d.date === date;
              return (
                <button
                  key={d.date}
                  disabled={!d.isWorking}
                  onClick={() => {
                    setDate(d.date);
                    setSlotId(null);
                  }}
                  aria-pressed={active}
                  className={cn(
                    "flex w-14 shrink-0 flex-col items-center rounded-xl border py-2.5 transition-all duration-200",
                    active ? "steel border-transparent text-bg" : "border-line bg-surface hover:border-accent/60",
                    !d.isWorking && "opacity-35",
                  )}
                >
                  <span className={cn("text-[11px] uppercase", active ? "text-bg/70" : "text-muted")}>
                    {formatWeekdayShort(d.date)}
                  </span>
                  <span className="text-lg font-semibold tabular-nums">{dayNumber(d.date)}</span>
                  <span className={cn("mt-0.5 h-1 w-1 rounded-full", count > 0 ? (active ? "bg-bg" : "bg-accent") : "bg-transparent")} />
                </button>
              );
            })}
          </div>

          <div>
            <h2 className="mb-3 text-sm text-muted">{formatDayFull(date)}</h2>
            {daySlots.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line p-5 text-sm text-muted">
                На этот день нет тренировок по направлению «{service.name}». Выберите другую дату.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {daySlots.map((s) => {
                  const unavailable = s.seatsLeft === 0 || s.alreadyBooked;
                  const active = s.sessionId === slotId;
                  return (
                    <button
                      key={s.sessionId}
                      disabled={unavailable}
                      onClick={() => setSlotId(s.sessionId)}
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
                        {s.alreadyBooked
                          ? "Вы уже записаны"
                          : s.seatsLeft === 0
                            ? t.status.full
                            : service.kind === "group"
                              ? `Свободно ${s.seatsLeft} из ${s.capacity}`
                              : t.status.available}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <Button size="lg" className="w-full sm:w-auto" disabled={!slot} onClick={() => setStep("confirm")}>
            Далее
          </Button>
        </div>
      )}

      {step === "confirm" && service && slot && (
        <div className="max-w-md animate-fade-in space-y-5">
          <BackButton onClick={() => setStep("time")} label="Изменить время" />
          <Card>
            <div className="text-sm text-muted">{formatDayFull(slot.date)}</div>
            <div className="mt-1 text-3xl font-semibold tabular-nums">
              {slot.start} – {endTime(slot.start, slot.durationMin)}
            </div>
            <div className="mt-3 text-lg">{service.name}</div>
            <div className="text-sm text-muted">
              {t.serviceKind[service.kind]} · {service.durationMin} мин
            </div>
            <p className="mt-4 border-t border-line pt-4 text-xs text-muted">
              Бесплатная отмена — не позднее чем за 12 часов. Тренировка спишется с абонемента после того, как тренер отметит посещение.
            </p>
          </Card>
          <Button size="lg" className="w-full" onClick={() => setStep("done")}>
            {t.actions.confirm}
          </Button>
        </div>
      )}

      {step === "done" && service && slot && (
        <div className="max-w-md animate-fade-in">
          <Card className="text-center">
            <span className="steel mx-auto flex h-14 w-14 items-center justify-center rounded-full text-bg">
              <Check size={28} strokeWidth={2} aria-hidden />
            </span>
            <h2 className="mt-4 text-xl font-semibold">Вы записаны</h2>
            <p className="mt-1 text-sm text-muted">
              {service.name}, <span>{formatDayFull(slot.date)}</span>, {slot.start}
            </p>
            <p className="mt-4 text-xs text-muted">{t.demo.notice}</p>
            <div className="mt-5 flex flex-col gap-2">
              <Link href="/client/trainings" className="text-sm underline underline-offset-4">
                Мои тренировки
              </Link>
            </div>
          </Card>
        </div>
      )}
    </div>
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
