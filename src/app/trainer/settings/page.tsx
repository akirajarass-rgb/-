import { Pencil, Plus, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Switch } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/misc";
import { Pill } from "@/components/ui/status-badge";
import { t } from "@/i18n";
import { services, trainer, workingHours } from "@/lib/mock/data";

export const metadata: Metadata = { title: t.nav.trainer.settings };

const WEEKDAYS = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"];

export default function SettingsPage() {
  return (
    <>
      <PageHeader title={t.nav.trainer.settings} />

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Рабочие часы */}
        <Card>
          <CardTitle>Рабочие дни и часы</CardTitle>
          <div className="divide-y divide-line/60">
            {workingHours.map((w) => (
              <div key={w.weekday} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
                <Switch defaultChecked={w.isWorking} label={`${WEEKDAYS[w.weekday - 1]} — рабочий день`} />
                <span className="flex-1 text-sm sm:w-32 sm:flex-none">{WEEKDAYS[w.weekday - 1]}</span>
                <div className="flex w-full items-center gap-1.5 sm:ml-auto sm:w-auto">
                  <Input type="time" defaultValue={w.from} className="h-9 flex-1 px-2 sm:w-[6.5rem] sm:flex-none" aria-label="С" />
                  <span className="text-muted">–</span>
                  <Input type="time" defaultValue={w.to} className="h-9 flex-1 px-2 sm:w-[6.5rem] sm:flex-none" aria-label="До" />
                </div>
              </div>
            ))}
          </div>
          <Button variant="outline" size="sm" className="mt-4">
            Добавить выходной день (отпуск, праздник)
          </Button>
        </Card>

        <div className="space-y-4">
          {/* Правила записи */}
          <Card>
            <CardTitle>Правила записи</CardTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Бесплатная отмена не позднее, ч">
                <Input type="number" min={0} max={72} defaultValue={12} />
              </Field>
              <Field label="Запись открыта вперёд, дней">
                <Input type="number" min={1} max={60} defaultValue={14} />
              </Field>
              <Field label="Подтверждение записей">
                <Select defaultValue="manual">
                  <option value="manual">Вручную тренером</option>
                  <option value="auto">Автоматически</option>
                </Select>
              </Field>
              <Field label="Шаг слотов, мин">
                <Select defaultValue="15">
                  <option value="15">15</option>
                  <option value="30">30</option>
                  <option value="60">60</option>
                </Select>
              </Field>
            </div>
          </Card>

          {/* Профиль тренера */}
          <Card>
            <CardTitle>Профиль</CardTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t.auth.firstName}>
                <Input defaultValue={trainer.firstName} />
              </Field>
              <Field label={t.auth.lastName}>
                <Input defaultValue={trainer.lastName} />
              </Field>
              <Field label={t.auth.phone}>
                <Input type="tel" defaultValue={trainer.phone} />
              </Field>
              <Field label="Валюта и часовой пояс">
                <Input defaultValue="KZT (₸) · Asia/Almaty" disabled />
              </Field>
            </div>
          </Card>
        </div>
      </div>

      {/* Направления */}
      <Card className="mt-4">
        <CardTitle
          action={
            <Button size="sm" variant="secondary">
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
                <button className="rounded-lg p-2 text-muted hover:bg-surface hover:text-text" aria-label={`${t.actions.edit}: ${s.name}`}>
                  <Pencil size={16} strokeWidth={1.5} />
                </button>
                <button className="rounded-lg p-2 text-muted hover:bg-surface hover:text-text" aria-label={`${t.actions.delete}: ${s.name}`}>
                  <Trash2 size={16} strokeWidth={1.5} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="mt-4 flex justify-end">
        <Button>{t.actions.save}</Button>
      </div>
    </>
  );
}
