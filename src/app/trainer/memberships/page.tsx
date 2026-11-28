import { Pencil, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader, Progress } from "@/components/ui/misc";
import { t } from "@/i18n";
import { formatDateShort } from "@/lib/date";
import { formatKzt, plural } from "@/lib/format";
import { clients, plans } from "@/lib/mock/data";
import { activeMembership, getPlan } from "@/lib/mock/queries";

export const metadata: Metadata = { title: t.nav.trainer.memberships };

export default function TrainerMembershipsPage() {
  const active = clients
    .map((c) => ({ client: c, m: activeMembership(c.id) }))
    .filter((x) => x.m)
    .sort((a, b) => a.m!.expiresAt.localeCompare(b.m!.expiresAt));

  return (
    <>
      <PageHeader
        title={t.nav.trainer.memberships}
        subtitle="Тарифы и абонементы клиентов"
        action={
          <Button size="sm">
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
              <button className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-text" aria-label={`${t.actions.edit}: ${p.name}`}>
                <Pencil size={16} strokeWidth={1.5} />
              </button>
            </div>
            <div className="text-sm text-muted">{plural(p.sessions, ["тренировка", "тренировки", "тренировок"])}</div>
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
        <div className="divide-y divide-line/60">
          {active.map(({ client, m }) => {
            const left = m!.sessionsTotal - m!.sessionsUsed;
            return (
              <Link
                key={m!.id}
                href={`/trainer/clients/${client.id}`}
                className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 py-3 transition-colors hover:text-accent sm:grid-cols-[1.2fr_1fr_8rem_6rem]"
              >
                <span className="truncate font-medium">
                  {client.firstName} {client.lastName}
                </span>
                <span className="text-right text-sm text-muted sm:order-last">до {formatDateShort(m!.expiresAt)}</span>
                <span className="hidden truncate text-sm text-muted sm:block">{getPlan(m!.planId).name}</span>
                <span className="col-span-2 flex items-center gap-2 text-sm tabular-nums sm:col-span-1">
                  <Progress value={left} max={m!.sessionsTotal} label="Остаток" />
                  <span className="w-10 shrink-0 text-right">
                    {left}/{m!.sessionsTotal}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </Card>
    </>
  );
}
