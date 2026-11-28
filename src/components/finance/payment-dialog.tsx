"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { t } from "@/i18n";
import { recordPayment } from "@/lib/domain/rules";
import { formatKzt } from "@/lib/format";
import { act, useApp } from "@/lib/store/app-context";
import type { PaymentMethod } from "@/lib/types";

/**
 * Ручная фиксация оплаты тренером.
 * Если выбран тариф — клиенту сразу выдаётся абонемент с этой даты.
 */
export function PaymentDialog({ open, onClose, clientId }: { open: boolean; onClose: () => void; clientId?: string }) {
  const { st, today } = useApp();
  const plans = st.plans.filter((p) => !p.archived);
  const [planId, setPlanId] = useState(plans[1]?.id ?? plans[0]?.id ?? "");
  const plan = plans.find((p) => p.id === planId);

  return (
    <Dialog open={open} onClose={onClose} title={t.actions.recordPayment}>
      <form
        key={String(open)}
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const ok = act(
            (s) =>
              recordPayment(s, {
                clientId: String(f.get("clientId")),
                planId: planId || null,
                amountKzt: Number(f.get("amount")),
                date: String(f.get("date")),
                method: String(f.get("method")) as PaymentMethod,
                comment: String(f.get("comment") ?? ""),
              }),
            planId ? "Оплата сохранена, абонемент выдан" : "Оплата сохранена",
          );
          if (ok) onClose();
        }}
      >
        <Field label="Клиент">
          <Select name="clientId" required defaultValue={clientId ?? ""}>
            <option value="" disabled>
              Выберите клиента
            </option>
            {st.clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.firstName} {c.lastName}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="За что" hint={plan ? `Выдаст абонемент: ${plan.sessions} трен., ${plan.validityDays} дней` : undefined}>
          <Select value={planId} onChange={(e) => setPlanId(e.target.value)}>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {formatKzt(p.priceKzt)}
              </option>
            ))}
            <option value="">Другое (без абонемента)</option>
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Сумма, ₸">
            <Input key={planId} name="amount" type="number" min={1} step={1} defaultValue={plan?.priceKzt} required inputMode="numeric" />
          </Field>
          <Field label="Дата">
            <Input name="date" type="date" defaultValue={today} required />
          </Field>
        </div>
        <Field label="Способ оплаты">
          <Select name="method" defaultValue="transfer">
            {Object.entries(t.paymentMethod).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Комментарий">
          <Textarea name="comment" placeholder="Необязательно" maxLength={200} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            {t.actions.back}
          </Button>
          <Button type="submit">{t.actions.save}</Button>
        </div>
      </form>
    </Dialog>
  );
}
