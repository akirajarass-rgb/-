"use client";

import { Ban, UserPlus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Select } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/status-badge";
import { t } from "@/i18n";
import { endTime } from "@/lib/date";
import { bookSession, cancelSession } from "@/lib/domain/rules";
import {
  bookingsForSession,
  clientName,
  getService,
  seatsTaken,
  sessionStartMs,
  UPCOMING_STATUSES,
} from "@/lib/domain/selectors";
import { cn } from "@/lib/format";
import { act, useApp } from "@/lib/store/app-context";
import type { Session } from "@/lib/types";
import { BookingActions } from "./booking-actions";

/** Карточка тренировки для тренера: участники, отметки, запись клиента, отмена тренировки */
export function SessionCard({ session }: { session: Session }) {
  const { st, now, nowMs } = useApp();
  const service = getService(st, session.serviceId);
  const taken = seatsTaken(st, session.id);
  const future = sessionStartMs(session) > nowMs;
  const participants = bookingsForSession(st, session.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const [addOpen, setAddOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [clientId, setClientId] = useState("");

  const candidates = st.clients.filter(
    (c) => !participants.some((b) => b.clientId === c.id && UPCOMING_STATUSES.includes(b.status)),
  );

  return (
    <div className={cn("rounded-2xl border border-line/60 bg-card p-4", session.cancelled && "opacity-60")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className={cn("text-lg font-semibold tabular-nums", session.cancelled && "line-through")}>
            {session.start} – {endTime(session.start, session.durationMin)}
          </div>
          <div className="text-sm text-muted">
            {service?.name ?? "Направление удалено"} · {service ? t.serviceKind[service.kind] : ""} · {taken}/{session.capacity}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {session.cancelled ? (
            <StatusBadge status="cancelled" />
          ) : (
            <>
              {taken === 0 && future && <StatusBadge status="available" />}
              {taken >= session.capacity && session.capacity > 1 && <StatusBadge status="full" />}
              {future && taken < session.capacity && (
                <Button size="sm" variant="secondary" onClick={() => setAddOpen(true)}>
                  <UserPlus size={16} strokeWidth={1.5} aria-hidden />
                  Записать
                </Button>
              )}
              {future && (
                <Button size="sm" variant="ghost" onClick={() => setCancelOpen(true)} aria-label="Отменить тренировку" title="Отменить тренировку">
                  <Ban size={16} strokeWidth={1.5} aria-hidden />
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {participants.length > 0 && (
        <ul className="mt-3 border-t border-line/60 pt-1">
          {participants.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <Link href={`/trainer/clients/view?id=${b.clientId}`} className="min-w-0 truncate hover:text-accent">
                {clientName(st, b.clientId)}
              </Link>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <BookingActions booking={b} session={session} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={addOpen} onClose={() => setAddOpen(false)} title="Записать клиента">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (act((s) => bookSession(s, { clientId, sessionId: session.id }, now), "Клиент записан")) {
              setAddOpen(false);
              setClientId("");
            }
          }}
        >
          <Select value={clientId} onChange={(e) => setClientId(e.target.value)} required aria-label="Клиент">
            <option value="" disabled>
              Выберите клиента
            </option>
            {candidates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.firstName} {c.lastName}
              </option>
            ))}
          </Select>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setAddOpen(false)}>
              {t.actions.back}
            </Button>
            <Button type="submit">Записать</Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={cancelOpen} onClose={() => setCancelOpen(false)} title="Отменить тренировку?">
        <p className="text-sm text-muted">
          {taken > 0
            ? `Записи ${taken} ${taken === 1 ? "клиента" : "клиентов"} будут отменены без списания с абонемента. Предупредите их лично — уведомления появятся позже.`
            : "На тренировку никто не записан."}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setCancelOpen(false)}>
            {t.actions.back}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              if (act((s) => cancelSession(s, { sessionId: session.id }, now), "Тренировка отменена")) setCancelOpen(false);
            }}
          >
            Отменить тренировку
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
