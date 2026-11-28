"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState, PageHeader, StatTile } from "@/components/ui/misc";
import { Pill } from "@/components/ui/status-badge";
import { t } from "@/i18n";
import { formatDateShort, formatMonthYear } from "@/lib/date";
import { deletePayment } from "@/lib/domain/rules";
import { clientName, incomeSummary } from "@/lib/domain/selectors";
import { formatKzt } from "@/lib/format";
import { act, useApp } from "@/lib/store/app-context";
import type { Payment } from "@/lib/types";
import { PaymentDialog } from "./payment-dialog";
import { Wallet } from "lucide-react";

export function FinanceView() {
  const { st, today } = useApp();
  const income = incomeSummary(st, today);
  const payments = [...st.payments].sort((a, b) => b.date.localeCompare(a.date));
  const [open, setOpen] = useState(() => new URLSearchParams(window.location.search).get("new") === "1");
  const [toDelete, setToDelete] = useState<Payment | null>(null);

  return (
    <>
      <PageHeader
        title={t.nav.trainer.finance}
        subtitle="Доход считается по оплатам, которые вы зафиксировали"
        action={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus size={16} strokeWidth={2} aria-hidden />
            {t.actions.recordPayment}
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label="Сегодня" value={formatKzt(income.day)} />
        <StatTile label="Эта неделя" value={formatKzt(income.week)} />
        <StatTile label={formatMonthYear(today)} value={formatKzt(income.month)} />
      </div>

      <Card className="mt-4">
        <CardTitle>Оплаты · {payments.length}</CardTitle>
        {payments.length === 0 ? (
          <EmptyState icon={Wallet} title="Оплат пока нет" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="py-2 pr-4 font-normal">Дата</th>
                  <th className="py-2 pr-4 font-normal">Клиент</th>
                  <th className="py-2 pr-4 font-normal">За что</th>
                  <th className="py-2 pr-4 font-normal">Способ</th>
                  <th className="py-2 text-right font-normal">Сумма</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-b border-line/60 last:border-0">
                    <td className="py-3 pr-4 text-muted tabular-nums">{formatDateShort(p.date)}</td>
                    <td className="py-3 pr-4">{clientName(st, p.clientId)}</td>
                    <td className="py-3 pr-4 text-muted">{p.comment}</td>
                    <td className="py-3 pr-4">
                      <Pill>{t.paymentMethod[p.method]}</Pill>
                    </td>
                    <td className="py-3 text-right font-medium tabular-nums">{formatKzt(p.amountKzt)}</td>
                    <td className="py-3 pl-2 text-right">
                      <button
                        onClick={() => setToDelete(p)}
                        className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-text"
                        aria-label={`${t.actions.delete} оплату`}
                      >
                        <Trash2 size={15} strokeWidth={1.5} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <PaymentDialog open={open} onClose={() => setOpen(false)} />

      <Dialog open={!!toDelete} onClose={() => setToDelete(null)} title="Удалить оплату?">
        {toDelete && (
          <>
            <p className="text-sm text-muted">
              {clientName(st, toDelete.clientId)}, {formatKzt(toDelete.amountKzt)} от {formatDateShort(toDelete.date)}.
              {toDelete.membershipId && " Абонемент, выданный по этой оплате, тоже будет удалён."}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setToDelete(null)}>
                {t.actions.back}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  if (act((s) => deletePayment(s, { id: toDelete.id }), "Оплата удалена")) setToDelete(null);
                }}
              >
                {t.actions.delete}
              </Button>
            </div>
          </>
        )}
      </Dialog>
    </>
  );
}
