"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { PageHeader, Progress } from "@/components/ui/misc";
import { t } from "@/i18n";
import { formatDateShort } from "@/lib/date";
import { archivePlan, savePlan } from "@/lib/domain/rules";
import { activeMembership, getPlan } from "@/lib/domain/selectors";
import { formatKzt, plural } from "@/lib/format";
import { act, useApp } from "@/lib/store/app-context";
import type { MembershipPlan } from "@/lib/types";

export function MembershipsView() {
  const { st, today } = useApp();
  const plans = st.plans.filter((p) => !p.archived);
  const [editing, setEditing] = useState<MembershipPlan | "new" | null>(null);
  const active = st.clients
    .flatMap((c) => {
      const m = activeMembership(st, c.id, today);
      return m ? [{ client: c, m }] : [];
    })
    .sort((a, b) => a.m.expiresAt.localeCompare(b.m.expiresAt));

  return (
    <>
      <PageHeader
        title={t.nav.trainer.memberships}
        subtitle="Тарифы и абонементы клиентов. Абонемент выдаётся при фиксации оплаты."
        action={
          <Button size="sm" onClick={() => setEditing("new")}>
            <Plus size={16} strokeWidth={2} aria-hidden />
            Новый тариф
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {plans.map((p) => (
          <Card key={p.id} className="flex flex-col">
            <div className="flex items-start justify-between gap-2">
              <div className="text-4xl font-semibold tabular-nums">{p.sessions}</div>
              <div className="flex">
                <button onClick={() => setEditing(p)} className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-text" aria-label={`${t.actions.edit}: ${p.name}`}>
                  <Pencil size={16} strokeWidth={1.5} />
                </button>
                <button
                  onClick={() => act((s) => archivePlan(s, { id: p.id }), "Тариф удалён. Выданные абонементы продолжают действовать")}
                  className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-text"
                  aria-label={`${t.actions.delete}: ${p.name}`}
                >
                  <Trash2 size={16} strokeWidth={1.5} />
                </button>
              </div>
            </div>
            <div className="text-sm text-muted">{plural(p.sessions, ["тренировка", "тренировки", "тренировок"])}</div>
            <div className="mt-1 truncate text-sm">{p.name}</div>
            <div className="mt-4 text-lg font-medium tabular-nums">{formatKzt(p.priceKzt)}</div>
            <div className="text-xs text-muted">
              действует {p.validityDays} дней
              {p.sessions > 1 && ` · ${formatKzt(Math.round(p.priceKzt / p.sessions))} за занятие`}
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-4">
        <CardTitle>Активные абонементы · {active.length}</CardTitle>
        {active.length === 0 && <p className="text-sm text-muted">Нет активных абонементов.</p>}
        <div className="divide-y divide-line/60">
          {active.map(({ client, m }) => {
            const left = m.sessionsTotal - m.sessionsUsed;
            return (
              <Link
                key={m.id}
                href={`/trainer/clients/view?id=${client.id}`}
                className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 py-3 transition-colors hover:text-accent sm:grid-cols-[1.2fr_1fr_8rem_6rem]"
              >
                <span className="truncate font-medium">
                  {client.firstName} {client.lastName}
                </span>
                <span className="text-right text-sm text-muted sm:order-last">до {formatDateShort(m.expiresAt)}</span>
                <span className="hidden truncate text-sm text-muted sm:block">{getPlan(st, m.planId)?.name}</span>
                <span className="col-span-2 flex items-center gap-2 text-sm tabular-nums sm:col-span-1">
                  <Progress value={left} max={m.sessionsTotal} label="Остаток" />
                  <span className="w-10 shrink-0 text-right">
                    {left}/{m.sessionsTotal}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </Card>

      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Новый тариф" : "Изменить тариф"}>
        {editing !== null && (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const ok = act(
                (s) =>
                  savePlan(s, {
                    id: editing === "new" ? undefined : editing.id,
                    name: String(f.get("name")),
                    sessions: Number(f.get("sessions")),
                    priceKzt: Number(f.get("price")),
                    validityDays: Number(f.get("days")),
                  }),
                "Тариф сохранён",
              );
              if (ok) setEditing(null);
            }}
          >
            <Field label="Название">
              <Input name="name" defaultValue={editing === "new" ? "" : editing.name} required maxLength={60} placeholder="Например: Абонемент на 16 тренировок" />
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Тренировок">
                <Input name="sessions" type="number" min={1} max={100} defaultValue={editing === "new" ? 16 : editing.sessions} required />
              </Field>
              <Field label="Цена, ₸">
                <Input name="price" type="number" min={0} step={500} defaultValue={editing === "new" ? 76000 : editing.priceKzt} required />
              </Field>
              <Field label="Дней">
                <Input name="days" type="number" min={1} max={365} defaultValue={editing === "new" ? 60 : editing.validityDays} required />
              </Field>
            </div>
            <p className="text-xs text-muted">Изменения касаются только новых абонементов. Уже выданные остаются как были.</p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                {t.actions.back}
              </Button>
              <Button type="submit">{t.actions.save}</Button>
            </div>
          </form>
        )}
      </Dialog>
    </>
  );
}
