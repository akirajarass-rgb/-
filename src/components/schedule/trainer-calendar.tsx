"use client";

import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Switch } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { StatusBadge } from "@/components/ui/status-badge";
import { t } from "@/i18n";
import {
  addDays,
  addMonths,
  dayNumber,
  daysInMonth,
  endTime,
  formatDayFull,
  formatDayMonth,
  formatMonthYear,
  formatWeekdayShort,
  startOfMonth,
  startOfWeek,
  weekday,
} from "@/lib/date";
import { cn } from "@/lib/format";
import type { BookingStatus, Service } from "@/lib/types";

/** Тренировка для календаря тренера — уже со списком участников */
export interface CalendarSession {
  id: string;
  date: string;
  start: string;
  durationMin: number;
  capacity: number;
  serviceName: string;
  kind: Service["kind"];
  participants: Array<{ name: string; status: BookingStatus }>;
}

type View = "day" | "week" | "month";

const WEEKDAY_LABELS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export function TrainerCalendar({
  today,
  sessions,
  workingWeekdays,
  services,
}: {
  today: string;
  sessions: CalendarSession[];
  workingWeekdays: number[];
  services: Service[];
}) {
  const [view, setView] = useState<View>("week");
  const [cursor, setCursor] = useState(today);
  const [createOpen, setCreateOpen] = useState(false);

  const on = (date: string) => sessions.filter((s) => s.date === date);
  const isWorking = (date: string) => workingWeekdays.includes(weekday(date));
  const taken = (s: CalendarSession) => s.participants.filter((p) => p.status !== "cancelled").length;

  const shift = (dir: 1 | -1) =>
    setCursor((c) => (view === "day" ? addDays(c, dir) : view === "week" ? addDays(c, 7 * dir) : addMonths(c, dir)));

  const weekStart = startOfWeek(cursor);
  const title =
    view === "day"
      ? formatDayFull(cursor)
      : view === "week"
        ? `${formatDayMonth(weekStart)} – ${formatDayMonth(addDays(weekStart, 6))}`
        : formatMonthYear(cursor);

  return (
    <div className="space-y-4">
      {/* Панель управления календарём */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Вид календаря"
          value={view}
          onChange={setView}
          options={[
            { value: "day", label: t.calendar.day },
            { value: "week", label: t.calendar.week },
            { value: "month", label: t.calendar.month },
          ]}
        />
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus size={16} strokeWidth={2} aria-hidden />
          Тренировка
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => shift(-1)} aria-label="Назад">
          <ChevronLeft size={18} strokeWidth={1.5} />
        </Button>
        <Button variant="outline" size="sm" onClick={() => shift(1)} aria-label="Вперёд">
          <ChevronRight size={18} strokeWidth={1.5} />
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setCursor(today)}>
          {t.calendar.today}
        </Button>
        <h2 className="ml-1 truncate text-base font-medium sm:text-lg">{title}</h2>
      </div>

      <div key={view + cursor} className="animate-fade-in">
        {view === "day" && <DayView items={on(cursor)} working={isWorking(cursor)} taken={taken} />}

        {view === "week" && (
          <div className="grid gap-2 md:grid-cols-7">
            {Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)).map((date) => (
              <div
                key={date}
                className={cn(
                  "rounded-xl border p-2 md:min-h-64",
                  date === today ? "border-accent/60 bg-card/60" : "border-line/60 bg-surface",
                )}
              >
                <button
                  onClick={() => {
                    setCursor(date);
                    setView("day");
                  }}
                  className="mb-2 flex w-full items-baseline gap-2 px-1 text-left hover:text-accent"
                >
                  <span className="text-xs text-muted uppercase">{formatWeekdayShort(date)}</span>
                  <span className="font-semibold tabular-nums">{dayNumber(date)}</span>
                  {!isWorking(date) && <span className="ml-auto text-[11px] text-muted">{t.calendar.dayOff}</span>}
                </button>
                <div className="space-y-1.5">
                  {on(date).map((s) => (
                    <div key={s.id} className="rounded-lg border border-line/60 bg-card px-2 py-1.5 text-xs">
                      <div className="flex justify-between gap-1 tabular-nums">
                        <span className="font-semibold">{s.start}</span>
                        <span className={taken(s) >= s.capacity ? "text-text" : "text-muted"}>
                          {taken(s)}/{s.capacity}
                        </span>
                      </div>
                      <div className="truncate text-muted">{s.serviceName}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {view === "month" && (
          <MonthView
            cursor={cursor}
            today={today}
            countOn={(d) => on(d).length}
            isWorking={isWorking}
            onPick={(d) => {
              setCursor(d);
              setView("day");
            }}
          />
        )}
      </div>

      <CreateSessionDialog open={createOpen} onClose={() => setCreateOpen(false)} services={services} date={cursor} />
    </div>
  );
}

function DayView({
  items,
  working,
  taken,
}: {
  items: CalendarSession[];
  working: boolean;
  taken: (s: CalendarSession) => number;
}) {
  if (!items.length) {
    return (
      <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">
        {working ? t.calendar.noSessions : t.calendar.dayOff}
      </p>
    );
  }
  return (
    <div className="space-y-2">
      {items.map((s) => (
        <div key={s.id} className="rounded-2xl border border-line/60 bg-card p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-lg font-semibold tabular-nums">
                {s.start} – {endTime(s.start, s.durationMin)}
              </div>
              <div className="text-sm text-muted">
                {s.serviceName} · {t.serviceKind[s.kind]} · {taken(s)}/{s.capacity}
              </div>
            </div>
            {taken(s) === 0 && <StatusBadge status="available" />}
            {taken(s) >= s.capacity && s.kind === "group" && <StatusBadge status="full" />}
          </div>
          {s.participants.length > 0 && (
            <ul className="mt-3 border-t border-line/60 pt-2">
              {s.participants.map((p) => (
                <li key={p.name} className="flex items-center justify-between gap-2 py-1.5 text-sm">
                  <span className="truncate">{p.name}</span>
                  <StatusBadge status={p.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

function MonthView({
  cursor,
  today,
  countOn,
  isWorking,
  onPick,
}: {
  cursor: string;
  today: string;
  countOn: (d: string) => number;
  isWorking: (d: string) => boolean;
  onPick: (d: string) => void;
}) {
  const first = startOfMonth(cursor);
  const lead = weekday(first) - 1; // пустые клетки до 1-го числа
  const total = daysInMonth(cursor);
  const cells: Array<string | null> = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: total }, (_, i) => addDays(first, i)),
  ];

  return (
    <div>
      <div className="mb-1 grid grid-cols-7 gap-1 text-center text-xs text-muted">
        {WEEKDAY_LABELS.map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((date, i) =>
          date ? (
            <button
              key={date}
              onClick={() => onPick(date)}
              className={cn(
                "flex aspect-square flex-col items-center justify-center rounded-lg border text-sm transition-colors sm:aspect-auto sm:h-20",
                date === today ? "border-accent" : "border-line/60",
                isWorking(date) ? "bg-surface hover:bg-card" : "bg-bg text-muted",
              )}
            >
              <span className="tabular-nums">{dayNumber(date)}</span>
              {countOn(date) > 0 && (
                <span className="mt-0.5 text-[11px] text-muted tabular-nums">
                  <span className="hidden sm:inline">тренировок: </span>
                  {countOn(date)}
                </span>
              )}
            </button>
          ) : (
            <div key={`e${i}`} />
          ),
        )}
      </div>
    </div>
  );
}

function CreateSessionDialog({
  open,
  onClose,
  services,
  date,
}: {
  open: boolean;
  onClose: () => void;
  services: Service[];
  date: string;
}) {
  const [serviceId, setServiceId] = useState(services[0]?.id);
  const service = services.find((s) => s.id === serviceId);

  return (
    <Dialog open={open} onClose={onClose} title="Новая тренировка">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          onClose();
        }}
      >
        <Field label="Направление">
          <Select value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {t.serviceKind[s.kind]}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Дата">
            <Input type="date" defaultValue={date} required />
          </Field>
          <Field label="Начало">
            <Input type="time" defaultValue="10:00" step={300} required />
          </Field>
          <Field label="Длительность, мин">
            <Input key={`d-${serviceId}`} type="number" min={15} max={240} step={5} defaultValue={service?.durationMin} required />
          </Field>
          <Field label="Мест">
            <Input
              key={`c-${serviceId}`}
              type="number"
              min={1}
              max={50}
              defaultValue={service?.capacity}
              disabled={service?.kind === "individual"}
              required
            />
          </Field>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-line p-3">
          <div className="text-sm">
            <div>Повторять каждую неделю</div>
            <div className="text-xs text-muted">Создаст тренировки на 4 недели вперёд</div>
          </div>
          <Switch label="Повторять каждую неделю" />
        </div>
        <p className="text-xs text-muted">{t.demo.notice}</p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            {t.actions.back}
          </Button>
          <Button type="submit">{t.actions.create}</Button>
        </div>
      </form>
    </Dialog>
  );
}
