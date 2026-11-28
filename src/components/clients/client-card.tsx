"use client";

import { ChevronLeft, Lock, Mail, Phone, UserX } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PaymentDialog } from "@/components/finance/payment-dialog";
import { SessionRow } from "@/components/schedule/session-row";
import { BookingActions } from "@/components/trainer/booking-actions";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/field";
import { Avatar, EmptyState, InfoRow, Progress } from "@/components/ui/misc";
import { StatusBadge } from "@/components/ui/status-badge";
import { t } from "@/i18n";
import { formatDateShort } from "@/lib/date";
import { updateTrainerNote } from "@/lib/domain/rules";
import {
  activeMembership,
  clientPayments,
  getClient,
  getPlan,
  pastClientBookings,
  serviceName,
  upcomingClientBookings,
} from "@/lib/domain/selectors";
import { formatKzt } from "@/lib/format";
import { act, useApp } from "@/lib/store/app-context";

/** Карточка клиента для тренера */
export function ClientCard() {
  // Адрес вида /trainer/clients/view?id=c1 — так страницу можно опубликовать как статический сайт
  const [id] = useState(() => new URLSearchParams(window.location.search).get("id") ?? "");
  const { st, nowMs, today } = useApp();
  const client = getClient(st, id);
  const [payOpen, setPayOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);

  if (!client) {
    return (
      <EmptyState icon={UserX} title="Клиент не найден" text="Возможно, ссылка устарела или демо-данные были сброшены." />
    );
  }

  const membership = activeMembership(st, client.id, today);
  const upcoming = upcomingClientBookings(st, client.id, nowMs);
  const history = pastClientBookings(st, client.id, nowMs);
  const visits = history.filter((h) => h.booking.status === "completed").length;
  const pays = clientPayments(st, client.id);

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
            <a href={`tel:${client.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1.5 hover:text-text">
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
              <div className="font-medium">{getPlan(st, membership.planId)?.name}</div>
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
          <Button variant="outline" size="sm" className="mt-4 w-full" onClick={() => setPayOpen(true)}>
            Оплата и выдача абонемента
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
          <form
            key={client.trainerNote}
            onSubmit={(e) => {
              e.preventDefault();
              const note = String(new FormData(e.currentTarget).get("note"));
              act((s) => updateTrainerNote(s, { clientId: client.id, note }), "Заметка сохранена");
            }}
          >
            <Textarea name="note" defaultValue={client.trainerNote} placeholder="Цели, ограничения, пожелания…" aria-label="Заметки тренера" maxLength={2000} />
            <div className="mt-2 flex items-center justify-between gap-2">
              <p className="text-xs text-muted">Клиент эти заметки не видит.</p>
              <Button type="submit" size="sm" variant="secondary">
                {t.actions.save}
              </Button>
            </div>
          </form>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>Предстоящие записи</CardTitle>
          {upcoming.length ? (
            upcoming.map(({ booking, session }) => (
              <SessionRow
                key={booking.id}
                session={session}
                title={serviceName(st, session.serviceId)}
                right={<BookingActions booking={booking} session={session} />}
              />
            ))
          ) : (
            <p className="text-sm text-muted">Нет записей.</p>
          )}
        </Card>
        <Card>
          <CardTitle>История посещений</CardTitle>
          {history.length ? (
            <>
              {(showAll ? history : history.slice(0, 8)).map(({ booking, session }) => (
                <SessionRow
                  key={booking.id}
                  session={session}
                  title={serviceName(st, session.serviceId)}
                  right={<StatusBadge status={booking.status} />}
                />
              ))}
              {history.length > 8 && !showAll && (
                <button onClick={() => setShowAll(true)} className="pt-3 text-sm text-muted hover:text-text">
                  Показать все ({history.length})
                </button>
              )}
            </>
          ) : (
            <p className="text-sm text-muted">Пока нет.</p>
          )}
        </Card>
      </div>

      <PaymentDialog open={payOpen} onClose={() => setPayOpen(false)} clientId={client.id} />
    </>
  );
}
