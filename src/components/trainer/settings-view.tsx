"use client";

import { Pencil, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { ResetDemoCard } from "@/components/shared/reset-demo";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Switch, Textarea } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/misc";
import { Pill } from "@/components/ui/status-badge";
import { t } from "@/i18n";
import { formatDayFull } from "@/lib/date";
import {
  addDayOff,
  archiveService,
  removeDayOff,
  saveService,
  updateSettings,
  updateTrainer,
  updateWorkingHours,
} from "@/lib/domain/rules";
import { act, useApp } from "@/lib/store/app-context";
import type { Service, WorkingDay } from "@/lib/types";

const WEEKDAYS = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"];

export function SettingsView() {
  return (
    <>
      <PageHeader title={t.nav.trainer.settings} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <WorkingHoursCard />
          <DaysOffCard />
        </div>
        <div className="space-y-4">
          <RulesCard />
          <ProfileCard />
        </div>
      </div>
      <ServicesCard />
      <div className="mt-4">
        <ResetDemoCard />
      </div>
    </>
  );
}

function WorkingHoursCard() {
  const { st } = useApp();
  const [hours, setHours] = useState<WorkingDay[]>(st.workingHours);
  const patch = (weekday: number, p: Partial<WorkingDay>) =>
    setHours((h) => h.map((d) => (d.weekday === weekday ? { ...d, ...p } : d)));
  const changed = JSON.stringify(hours) !== JSON.stringify(st.workingHours);

  return (
    <Card>
      <CardTitle>Рабочие дни и часы</CardTitle>
      <div className="divide-y divide-line/60">
        {hours.map((w) => (
          <div key={w.weekday} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
            <Switch checked={w.isWorking} onChange={(v) => patch(w.weekday, { isWorking: v })} label={`${WEEKDAYS[w.weekday - 1]} — рабочий день`} />
            <span className={`flex-1 text-sm sm:w-32 sm:flex-none ${w.isWorking ? "" : "text-muted"}`}>{WEEKDAYS[w.weekday - 1]}</span>
            <div className="flex w-full items-center gap-1.5 sm:ml-auto sm:w-auto">
              <Input type="time" value={w.from} disabled={!w.isWorking} onChange={(e) => patch(w.weekday, { from: e.target.value })} className="h-9 flex-1 px-2 sm:w-[6.5rem] sm:flex-none" aria-label={`${WEEKDAYS[w.weekday - 1]}: с`} />
              <span className="text-muted">–</span>
              <Input type="time" value={w.to} disabled={!w.isWorking} onChange={(e) => patch(w.weekday, { to: e.target.value })} className="h-9 flex-1 px-2 sm:w-[6.5rem] sm:flex-none" aria-label={`${WEEKDAYS[w.weekday - 1]}: до`} />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">Уже созданные тренировки не меняются. Новые можно ставить только в рабочие часы.</p>
      <Button className="mt-3" size="sm" disabled={!changed} onClick={() => act((s) => updateWorkingHours(s, hours), "Рабочие часы сохранены")}>
        {t.actions.save}
      </Button>
    </Card>
  );
}

function DaysOffCard() {
  const { st, now, today } = useApp();
  const upcoming = st.daysOff.filter((d) => d.date >= today);
  return (
    <Card>
      <CardTitle>Выходные и отпуск</CardTitle>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = new FormData(form);
          if (act((s) => addDayOff(s, { date: String(f.get("date")), reason: String(f.get("reason")) }, now), "Выходной добавлен")) form.reset();
        }}
      >
        <div className="min-w-36 flex-1">
          <Field label="Дата">
            <Input name="date" type="date" min={today} required />
          </Field>
        </div>
        <div className="min-w-36 flex-1">
          <Field label="Причина">
            <Input name="reason" placeholder="Отпуск, праздник…" maxLength={60} />
          </Field>
        </div>
        <Button type="submit" size="md" variant="secondary">
          <Plus size={16} strokeWidth={2} aria-hidden />
          {t.actions.add}
        </Button>
      </form>
      {upcoming.length > 0 && (
        <ul className="mt-3 divide-y divide-line/60">
          {upcoming.map((d) => (
            <li key={d.date} className="flex items-center justify-between gap-2 py-2 text-sm">
              <span>
                {formatDayFull(d.date)}
                {d.reason && <span className="text-muted"> · {d.reason}</span>}
              </span>
              <button
                onClick={() => act((s) => removeDayOff(s, { date: d.date }), "Выходной убран")}
                className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-text"
                aria-label={`Убрать выходной ${d.date}`}
              >
                <X size={16} strokeWidth={1.5} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted">Пустые тренировки в этот день отменятся автоматически. Если есть записи — сначала отмените их.</p>
    </Card>
  );
}

function RulesCard() {
  const { st } = useApp();
  return (
    <Card>
      <CardTitle>Правила записи</CardTitle>
      <form
        key={JSON.stringify(st.settings)}
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          act(
            (s) =>
              updateSettings(s, {
                cancelHours: Number(f.get("cancelHours")),
                bookingWindowDays: Number(f.get("window")),
                autoConfirm: f.get("confirm") === "auto",
                chargeNoShow: f.get("noShow") === "charge",
              }),
            "Правила сохранены",
          );
        }}
      >
        <Field label="Бесплатная отмена не позднее, ч">
          <Input name="cancelHours" type="number" min={0} max={72} defaultValue={st.settings.cancelHours} required />
        </Field>
        <Field label="Запись открыта вперёд, дней">
          <Input name="window" type="number" min={1} max={60} defaultValue={st.settings.bookingWindowDays} required />
        </Field>
        <Field label="Подтверждение записей">
          <Select name="confirm" defaultValue={st.settings.autoConfirm ? "auto" : "manual"}>
            <option value="manual">Вручную тренером</option>
            <option value="auto">Автоматически</option>
          </Select>
        </Field>
        <Field label="При неявке">
          <Select name="noShow" defaultValue={st.settings.chargeNoShow ? "charge" : "free"}>
            <option value="charge">Списывать тренировку</option>
            <option value="free">Не списывать</option>
          </Select>
        </Field>
        <div className="sm:col-span-2">
          <Button type="submit" size="sm">
            {t.actions.save}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function ProfileCard() {
  const { st } = useApp();
  return (
    <Card>
      <CardTitle>Профиль тренера</CardTitle>
      <form
        key={JSON.stringify(st.trainer)}
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          act(
            (s) =>
              updateTrainer(s, {
                ...s.trainer,
                firstName: String(f.get("firstName")),
                lastName: String(f.get("lastName")),
                phone: String(f.get("phone")),
              }),
            "Профиль сохранён",
          );
        }}
      >
        <Field label={t.auth.firstName}>
          <Input name="firstName" defaultValue={st.trainer.firstName} required maxLength={40} />
        </Field>
        <Field label={t.auth.lastName}>
          <Input name="lastName" defaultValue={st.trainer.lastName} required maxLength={40} />
        </Field>
        <Field label={t.auth.phone}>
          <Input name="phone" type="tel" defaultValue={st.trainer.phone} required />
        </Field>
        <Field label="Валюта и часовой пояс">
          <Input value="KZT (₸) · Asia/Almaty" disabled readOnly />
        </Field>
        <div className="sm:col-span-2">
          <Button type="submit" size="sm">
            {t.actions.save}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function ServicesCard() {
  const { st, now } = useApp();
  const services = st.services.filter((s) => !s.archived);
  const [editing, setEditing] = useState<Service | "new" | null>(null);
  const [kind, setKind] = useState<Service["kind"]>("individual");
  const [toDelete, setToDelete] = useState<Service | null>(null);

  const open = (s: Service | "new") => {
    setKind(s === "new" ? "individual" : s.kind);
    setEditing(s);
  };

  return (
    <Card className="mt-4">
      <CardTitle
        action={
          <Button size="sm" variant="secondary" onClick={() => open("new")}>
            <Plus size={16} strokeWidth={2} aria-hidden />
            Направление
          </Button>
        }
      >
        Направления тренировок
      </CardTitle>
      <div className="divide-y divide-line/60">
        {services.map((s) => (
          <div key={s.id} className="flex flex-wrap items-center gap-2 py-3 sm:gap-3">
            <div className="w-full min-w-0 sm:w-auto sm:flex-1">
              <div className="font-medium">{s.name}</div>
              <div className="truncate text-sm text-muted">{s.description}</div>
            </div>
            <Pill>{t.serviceKind[s.kind]}</Pill>
            <Pill>{s.durationMin} мин</Pill>
            {s.kind === "group" && <Pill>до {s.capacity} чел.</Pill>}
            <div className="ml-auto flex">
              <button onClick={() => open(s)} className="rounded-lg p-2 text-muted hover:bg-surface hover:text-text" aria-label={`${t.actions.edit}: ${s.name}`}>
                <Pencil size={16} strokeWidth={1.5} />
              </button>
              <button onClick={() => setToDelete(s)} className="rounded-lg p-2 text-muted hover:bg-surface hover:text-text" aria-label={`${t.actions.delete}: ${s.name}`}>
                <Trash2 size={16} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Новое направление" : "Изменить направление"}>
        {editing !== null && (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const ok = act(
                (s) =>
                  saveService(s, {
                    id: editing === "new" ? undefined : editing.id,
                    name: String(f.get("name")),
                    description: String(f.get("description")),
                    durationMin: Number(f.get("duration")),
                    kind,
                    capacity: kind === "group" ? Number(f.get("capacity")) : 1,
                  }),
                "Направление сохранено",
              );
              if (ok) setEditing(null);
            }}
          >
            <Field label="Название">
              <Input name="name" defaultValue={editing === "new" ? "" : editing.name} required maxLength={60} placeholder="Например: Функциональный тренинг" />
            </Field>
            <Field label="Описание">
              <Textarea name="description" defaultValue={editing === "new" ? "" : editing.description} maxLength={200} />
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Тип">
                <Select value={kind} onChange={(e) => setKind(e.target.value as Service["kind"])}>
                  <option value="individual">Индивид.</option>
                  <option value="group">Групповая</option>
                </Select>
              </Field>
              <Field label="Минут">
                <Input name="duration" type="number" min={15} max={240} step={5} defaultValue={editing === "new" ? 60 : editing.durationMin} required />
              </Field>
              <Field label="Мест">
                {kind === "group" ? (
                  <Input name="capacity" type="number" min={2} max={50} defaultValue={editing === "new" || editing.kind !== "group" ? 8 : editing.capacity} required />
                ) : (
                  <Input value={1} disabled readOnly />
                )}
              </Field>
            </div>
            <p className="text-xs text-muted">Изменения касаются новых тренировок. Уже созданные сохраняют свою длительность и места.</p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                {t.actions.back}
              </Button>
              <Button type="submit">{t.actions.save}</Button>
            </div>
          </form>
        )}
      </Dialog>

      <Dialog open={!!toDelete} onClose={() => setToDelete(null)} title="Удалить направление?">
        {toDelete && (
          <>
            <p className="text-sm text-muted">
              «{toDelete.name}» исчезнет из записи. Будущие пустые тренировки по нему отменятся, история посещений сохранится.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setToDelete(null)}>
                {t.actions.back}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  if (act((s) => archiveService(s, { id: toDelete.id }, now), "Направление удалено")) setToDelete(null);
                }}
              >
                {t.actions.delete}
              </Button>
            </div>
          </>
        )}
      </Dialog>
    </Card>
  );
}
