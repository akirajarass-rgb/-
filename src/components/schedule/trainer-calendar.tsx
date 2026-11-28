"use client";

import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { SessionCard } from "@/components/trainer/session-card";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/misc";
import { Segmented } from "@/components/ui/segmented";
import { t } from "@/i18n";
import {
  addDays,
  addMonths,
  dayNumber,
  daysInMonth,
  formatDayFull,
  formatDayMonth,
  formatMonthYear,
  formatWeekdayShort,
  startOfMonth,
  startOfWeek,
  weekday,
} from "@/lib/date";
import { createSessions } from "@/lib/domain/rules";
import { isDayOff, isWorkingDay, seatsTaken, serviceName, sessionsOn } from "@/lib/domain/selectors";
import { cn } from "@/lib/format";
import { act, useApp } from "@/lib/store/app-context";

type View = "day" | "week" | "month";

const WEEKDAY_LABELS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

/** Расписание тренера: день / неделя / месяц и создание тренировок */
export function TrainerCalendar() {
  const { st, today } = useApp();
  const [view, setView] = useState<View>("week");
  const [cursor, setCursor] = useState(today);
  // ?new=1 — сразу открыть окно создания (кнопка с панели управления)
  const [createOpen, setCreateOpen] = useState(() => new URLSearchParams(window.location.search).get("new") === "1");

  const shift = (dir: 1 | -1) =>
    setCursor((c) => (view === "day" ? addDays(c, dir) : view === "week" ? addDays(c, 7 * dir) : addMonths(c, dir)));
  const openDay = (d: string) => {
    setCursor(d);
    setView("day");
  };

  const weekStart = startOfWeek(cursor);
  const title =
    view === "day"
      ? formatDayFull(cursor)
      : view === "week"
        ? `${formatDayMonth(weekStart)} – ${formatDayMonth(addDays(weekStart, 6))}`
        : formatMonthYear(cursor);

  return (
    <>
      <PageHeader title={t.nav.trainer.schedule} subtitle="Время указано по Алматы (UTC+5)" />
      <div className="space-y-4">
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
          {view === "day" && (
            <div className="space-y-2">
              {sessionsOn(st, cursor).length === 0 ? (
                <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">
                  {isWorkingDay(st, cursor) ? t.calendar.noSessions : t.calendar.dayOff}
                </p>
              ) : (
                sessionsOn(st, cursor).map((s) => <SessionCard key={s.id} session={s} />)
              )}
            </div>
          )}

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
                  <button onClick={() => openDay(date)} className="mb-2 flex w-full items-baseline gap-2 px-1 text-left hover:text-accent">
                    <span className="text-xs text-muted uppercase">{formatWeekdayShort(date)}</span>
                    <span className="font-semibold tabular-nums">{dayNumber(date)}</span>
                    {!isWorkingDay(st, date) && (
                      <span className="ml-auto text-[11px] text-muted">{isDayOff(st, date) ? "Отпуск" : t.calendar.dayOff}</span>
                    )}
                  </button>
                  <div className="space-y-1.5">
                    {sessionsOn(st, date).map((s) => {
                      const taken = seatsTaken(st, s.id);
                      return (
                        <button
                          key={s.id}
                          onClick={() => openDay(date)}
                          className={cn(
                            "block w-full rounded-lg border border-line/60 bg-card px-2 py-1.5 text-left text-xs transition-colors hover:border-accent/60",
                            s.cancelled && "opacity-50",
                          )}
                        >
                          <div className={cn("flex justify-between gap-1 tabular-nums", s.cancelled && "line-through")}>
                            <span className="font-semibold">{s.start}</span>
                            <span className={taken >= s.capacity ? "text-text" : "text-muted"}>
                              {taken}/{s.capacity}
                            </span>
                          </div>
                          <div className="truncate text-muted">{serviceName(st, s.serviceId)}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {view === "month" && <MonthView cursor={cursor} onPick={openDay} />}
        </div>

        <CreateSessionDialog open={createOpen} onClose={() => setCreateOpen(false)} date={cursor < today ? today : cursor} />
      </div>
    </>
  );
}

function MonthView({ cursor, onPick }: { cursor: string; onPick: (d: string) => void }) {
  const { st, today } = useApp();
  const first = startOfMonth(cursor);
  const cells: Array<string | null> = [
    ...Array.from({ length: weekday(first) - 1 }, () => null),
    ...Array.from({ length: daysInMonth(cursor) }, (_, i) => addDays(first, i)),
  ];

  return (
    <div>
      <div className="mb-1 grid grid-cols-7 gap-1 text-center text-xs text-muted">
        {WEEKDAY_LABELS.map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((date, i) => {
          if (!date) return <div key={`e${i}`} />;
          const count = sessionsOn(st, date).filter((s) => !s.cancelled).length;
          return (
            <button
              key={date}
              onClick={() => onPick(date)}
              aria-label={`${formatDayFull(date)}, тренировок: ${count}`}
              className={cn(
                "flex aspect-square flex-col items-center justify-center rounded-lg border text-sm transition-colors sm:aspect-auto sm:h-20",
                date === today ? "border-accent" : "border-line/60",
                isWorkingDay(st, date) ? "bg-surface hover:bg-card" : "bg-bg text-muted",
              )}
            >
              <span className="tabular-nums">{dayNumber(date)}</span>
              {count > 0 && (
                <span className="mt-0.5 text-[11px] text-muted tabular-nums">
                  <span className="hidden sm:inline">тренировок: </span>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CreateSessionDialog({ open, onClose, date }: { open: boolean; onClose: () => void; date: string }) {
  const { st, now } = useApp();
  const services = st.services.filter((s) => !s.archived);
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const service = services.find((s) => s.id === serviceId);

  return (
    <Dialog open={open} onClose={onClose} title="Новая тренировка">
      <form
        key={`${date}-${open}`}
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const repeat = Number(f.get("repeat"));
          const ok = act(
            (s) =>
              createSessions(
                s,
                {
                  serviceId,
                  date: String(f.get("date")),
                  start: String(f.get("start")),
                  durationMin: Number(f.get("duration")),
                  capacity: Number(f.get("capacity") ?? 1),
                  repeatWeeks: repeat,
                },
                now,
              ),
            repeat > 0 ? `Создано тренировок: ${repeat + 1}` : "Тренировка создана",
          );
          if (ok) onClose();
        }}
      >
        <Field label="Направление">
          <Select value={serviceId} onChange={(e) => setServiceId(e.target.value)} required>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {t.serviceKind[s.kind]}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Дата">
            <Input name="date" type="date" defaultValue={date} required />
          </Field>
          <Field label="Начало">
            <Input name="start" type="time" defaultValue="10:00" step={300} required />
          </Field>
          <Field label="Длительность, мин">
            <Input key={`d-${serviceId}`} name="duration" type="number" min={15} max={240} step={5} defaultValue={service?.durationMin} required />
          </Field>
          <Field label="Мест">
            {service?.kind === "individual" ? (
              <Input value={1} disabled readOnly />
            ) : (
              <Input key={`c-${serviceId}`} name="capacity" type="number" min={1} max={50} defaultValue={service?.capacity} required />
            )}
          </Field>
        </div>
        <Field label="Повторять" hint="Серия создаётся целиком: если хотя бы одна дата не подходит, не создаётся ничего">
          <Select name="repeat" defaultValue="0">
            <option value="0">Не повторять</option>
            <option value="3">Каждую неделю, 4 недели</option>
            <option value="7">Каждую неделю, 8 недель</option>
            <option value="11">Каждую неделю, 12 недель</option>
          </Select>
        </Field>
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
