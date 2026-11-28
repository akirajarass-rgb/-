import type { Metadata } from "next";
import { RecordPaymentButton } from "@/components/finance/payment-dialog";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader, StatTile } from "@/components/ui/misc";
import { Pill } from "@/components/ui/status-badge";
import { t } from "@/i18n";
import { formatDateShort, formatMonthYear } from "@/lib/date";
import { formatKzt } from "@/lib/format";
import { clients, payments, plans, TODAY } from "@/lib/mock/data";
import { getClient, incomeSummary } from "@/lib/mock/queries";

export const metadata: Metadata = { title: t.nav.trainer.finance };

export default function FinancePage() {
  const income = incomeSummary();

  return (
    <>
      <PageHeader
        title={t.nav.trainer.finance}
        subtitle="Доход считается по оплатам, которые вы зафиксировали"
        action={
          <RecordPaymentButton
            today={TODAY}
            plans={plans}
            clients={clients.map((c) => ({ id: c.id, name: `${c.firstName} ${c.lastName}` }))}
          />
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label="Сегодня" value={formatKzt(income.day)} />
        <StatTile label="Эта неделя" value={formatKzt(income.week)} />
        <StatTile label={formatMonthYear(TODAY)} value={formatKzt(income.month)} />
      </div>

      <Card className="mt-4">
        <CardTitle>Оплаты</CardTitle>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-muted">
                <th className="py-2 pr-4 font-normal">Дата</th>
                <th className="py-2 pr-4 font-normal">Клиент</th>
                <th className="py-2 pr-4 font-normal">За что</th>
                <th className="py-2 pr-4 font-normal">Способ</th>
                <th className="py-2 text-right font-normal">Сумма</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => {
                const c = getClient(p.clientId)!;
                return (
                  <tr key={p.id} className="border-b border-line/60 last:border-0">
                    <td className="py-3 pr-4 text-muted tabular-nums">{formatDateShort(p.date)}</td>
                    <td className="py-3 pr-4">
                      {c.firstName} {c.lastName}
                    </td>
                    <td className="py-3 pr-4 text-muted">{p.comment}</td>
                    <td className="py-3 pr-4">
                      <Pill>{t.paymentMethod[p.method]}</Pill>
                    </td>
                    <td className="py-3 text-right font-medium tabular-nums">{formatKzt(p.amountKzt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
