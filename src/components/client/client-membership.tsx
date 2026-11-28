"use client";

import { Ticket } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/card";
import { EmptyState, InfoRow, PageHeader, Progress } from "@/components/ui/misc";
import { formatDateShort } from "@/lib/date";
import { formatKzt, plural } from "@/lib/format";
import { activeMembership, clientPayments, getPlan, membershipHistory } from "@/lib/domain/selectors";
import { useApp } from "@/lib/store/app-context";

export function ClientMembershipView() {
  const { st, me, today } = useApp();
  const active = activeMembership(st, me!.id, today);
  const history = membershipHistory(st, me!.id).filter((m) => m.id !== active?.id);
  const payments = clientPayments(st, me!.id);
  const plans = st.plans.filter((p) => !p.archived);

  return (
    <>
      <PageHeader title="Мой абонемент" />

      <div className="grid gap-4 lg:grid-cols-2">
        {active ? (
          <Card className="relative overflow-hidden">
            <div aria-hidden className="steel pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full opacity-10 blur-2xl" />
            <CardTitle>Активный</CardTitle>
            <div className="text-lg font-medium">{getPlan(st, active.planId)?.name}</div>
            <div className="mt-6 flex items-baseline gap-2">
              <span className="text-5xl font-semibold tracking-tight tabular-nums">{active.sessionsTotal - active.sessionsUsed}</span>
              <span className="text-muted">
                из {active.sessionsTotal} {plural(active.sessionsTotal, ["тренировки", "тренировок", "тренировок"])}
              </span>
            </div>
            <div className="mt-4">
              <Progress value={active.sessionsTotal - active.sessionsUsed} max={active.sessionsTotal} label="Остаток тренировок" />
            </div>
            <div className="mt-5">
              <InfoRow label="Использовано">{active.sessionsUsed}</InfoRow>
              <InfoRow label="Начало">{formatDateShort(active.startsAt)}</InfoRow>
              <InfoRow label="Действует до">{formatDateShort(active.expiresAt)}</InfoRow>
              <InfoRow label="Осталось дней">
                {Math.max(0, Math.round((Date.parse(active.expiresAt) - Date.parse(today)) / 86_400_000))}
              </InfoRow>
            </div>
          </Card>
        ) : (
          <EmptyState icon={Ticket} title="Активного абонемента нет" text="Абонемент оформляет тренер после оплаты." />
        )}

        <Card>
          <CardTitle>Тарифы</CardTitle>
          {plans.map((p) => (
            <InfoRow key={p.id} label={p.name}>
              <span className="font-medium tabular-nums">{formatKzt(p.priceKzt)}</span>
              <span className="block text-xs text-muted">{p.validityDays} дней</span>
            </InfoRow>
          ))}
          <p className="mt-3 text-xs text-muted">Чтобы продлить абонемент, обратитесь к тренеру — оплата фиксируется вручную.</p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>Прошлые абонементы</CardTitle>
          {history.length ? (
            history.map((m) => (
              <InfoRow key={m.id} label={getPlan(st, m.planId)?.name ?? "Абонемент"}>
                {formatDateShort(m.startsAt)} – {formatDateShort(m.expiresAt)}
                <span className="block text-xs text-muted">
                  использовано {m.sessionsUsed} из {m.sessionsTotal}
                </span>
              </InfoRow>
            ))
          ) : (
            <p className="text-sm text-muted">Нет.</p>
          )}
        </Card>
        <Card>
          <CardTitle>Оплаты</CardTitle>
          {payments.length ? (
            payments.map((p) => (
              <InfoRow key={p.id} label={formatDateShort(p.date)}>
                <span className="tabular-nums">{formatKzt(p.amountKzt)}</span>
                <span className="block text-xs text-muted">{p.comment}</span>
              </InfoRow>
            ))
          ) : (
            <p className="text-sm text-muted">Оплат пока нет.</p>
          )}
        </Card>
      </div>
    </>
  );
}
