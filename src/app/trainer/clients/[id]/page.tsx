import { ChevronLeft, Lock, Mail, Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SessionRow } from "@/components/schedule/session-row";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/field";
import { Avatar, InfoRow, Progress } from "@/components/ui/misc";
import { StatusBadge } from "@/components/ui/status-badge";
import { t } from "@/i18n";
import { formatDateShort } from "@/lib/date";
import { formatKzt } from "@/lib/format";
import { clients } from "@/lib/mock/data";
import {
  activeMembership,
  clientPayments,
  getClient,
  getPlan,
  pastClientBookings,
  upcomingClientBookings,
} from "@/lib/mock/queries";

/** Заранее создаём страницы всех тестовых клиентов */
export function generateStaticParams() {
  return clients.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: PageProps<"/trainer/clients/[id]">): Promise<Metadata> {
  const c = getClient((await params).id);
  return { title: c ? `${c.firstName} ${c.lastName}` : "Клиент" };
}

export default async function ClientCardPage({ params }: PageProps<"/trainer/clients/[id]">) {
  const { id } = await params;
  const client = getClient(id);
  if (!client) notFound();

  const membership = activeMembership(client.id);
  const upcoming = upcomingClientBookings(client.id);
  const history = pastClientBookings(client.id);
  const visits = history.filter((h) => h.booking.status === "completed").length;
  const pays = clientPayments(client.id);

  return (
    <>
      <Link href="/trainer/clients" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-text">
        <ChevronLeft size={18} strokeWidth={1.5} aria-hidden />
        {t.nav.trainer.clients}
      </Link>

      <header className="mb-6 flex flex-wrap items-center gap-4">
        <Avatar firstName={client.firstName} lastName={client.lastName} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {client.firstName} {client.lastName}
          </h1>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            <a href={`tel:${client.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 hover:text-text">
              <Phone size={14} strokeWidth={1.5} aria-hidden />
              {client.phone}
            </a>
            <a href={`mailto:${client.email}`} className="inline-flex items-center gap-1.5 hover:text-text">
              <Mail size={14} strokeWidth={1.5} aria-hidden />
              {client.email}
            </a>
          </div>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardTitle>Абонемент</CardTitle>
          {membership ? (
            <>
              <div className="font-medium">{getPlan(membership.planId).name}</div>
              <div className="mt-3 text-3xl font-semibold tabular-nums">
                {membership.sessionsTotal - membership.sessionsUsed}
                <span className="text-base font-normal text-muted"> / {membership.sessionsTotal}</span>
              </div>
              <div className="mt-3">
                <Progress value={membership.sessionsTotal - membership.sessionsUsed} max={membership.sessionsTotal} label="Остаток" />
              </div>
              <div className="mt-3 text-xs text-muted">до {formatDateShort(membership.expiresAt)}</div>
            </>
          ) : (
            <p className="text-sm text-muted">Нет активного абонемента</p>
          )}
          <Button variant="outline" size="sm" className="mt-4 w-full">
            Выдать абонемент
          </Button>
        </Card>

        <Card>
          <CardTitle>Сводка</CardTitle>
          <InfoRow label="Дата регистрации">{formatDateShort(client.registeredAt)}</InfoRow>
          <InfoRow label="Посещений">{visits}</InfoRow>
          <InfoRow label="Предстоящих">{upcoming.length}</InfoRow>
          <InfoRow label="Оплачено всего">{formatKzt(pays.reduce((s, p) => s + p.amountKzt, 0))}</InfoRow>
        </Card>

        <Card>
          <CardTitle>
            <span className="inline-flex items-center gap-1.5">
              <Lock size={13} strokeWidth={1.75} aria-hidden />
              Заметки тренера
            </span>
          </CardTitle>
          <Textarea defaultValue={client.trainerNote} placeholder="Цели, ограничения, пожелания…" aria-label="Заметки тренера" />
          <p className="mt-2 text-xs text-muted">Видно только вам. Клиент эти заметки не видит.</p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>Предстоящие записи</CardTitle>
          {upcoming.length ? (
            upcoming.map(({ booking, session, service }) => (
              <SessionRow key={booking.id} session={session} service={service} right={<StatusBadge status={booking.status} />} />
            ))
          ) : (
            <p className="text-sm text-muted">Нет записей.</p>
          )}
        </Card>
        <Card>
          <CardTitle>История посещений</CardTitle>
          {history.length ? (
            history.slice(0, 10).map(({ booking, session, service }) => (
              <SessionRow key={booking.id} session={session} service={service} right={<StatusBadge status={booking.status} />} />
            ))
          ) : (
            <p className="text-sm text-muted">Пока нет.</p>
          )}
        </Card>
      </div>
    </>
  );
}
