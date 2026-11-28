"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { t } from "@/i18n";
import type { MembershipPlan } from "@/lib/types";

/** Ручная фиксация оплаты тренером */
export function RecordPaymentButton({
  clients,
  plans,
  today,
}: {
  clients: Array<{ id: string; name: string }>;
  plans: MembershipPlan[];
  today: string;
}) {
  const [open, setOpen] = useState(false);
  const [planId, setPlanId] = useState(plans[0]?.id ?? "");
  const plan = plans.find((p) => p.id === planId);

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <Plus size={16} strokeWidth={2} aria-hidden />
        {t.actions.recordPayment}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t.actions.recordPayment}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setOpen(false);
          }}
        >
          <Field label="Клиент">
            <Select required defaultValue="">
              <option value="" disabled>
                Выберите клиента
              </option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="За что">
            <Select value={planId} onChange={(e) => setPlanId(e.target.value)}>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Сумма, ₸">
              <Input key={planId} type="number" min={1} step={1} defaultValue={plan?.priceKzt} required inputMode="numeric" />
            </Field>
            <Field label="Дата">
              <Input type="date" defaultValue={today} required />
            </Field>
          </div>
          <Field label="Способ оплаты">
            <Select defaultValue="transfer">
              {Object.entries(t.paymentMethod).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Комментарий">
            <Textarea placeholder="Необязательно" />
          </Field>
          <p className="text-xs text-muted">После сохранения клиенту автоматически выдаётся выбранный абонемент. {t.demo.notice}</p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              {t.actions.back}
            </Button>
            <Button type="submit">{t.actions.save}</Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
