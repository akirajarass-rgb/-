"use client";

import { CalendarX2 } from "lucide-react";
import { useState } from "react";
import { SessionRow } from "@/components/schedule/session-row";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { Segmented } from "@/components/ui/segmented";
import { Pill, StatusBadge } from "@/components/ui/status-badge";
import { t } from "@/i18n";
import { endTime, formatDayFull } from "@/lib/date";
import { cancelBooking, isLateCancel } from "@/lib/domain/rules";
import { pastClientBookings, serviceName, upcomingClientBookings } from "@/lib/domain/selectors";
import { act, useApp } from "@/lib/store/app-context";
import type { Booking, Session } from "@/lib/types";

type Item = { booking: Booking; session: Session };

/** «Мои тренировки»: вкладки «Предстоящие / История», отмена и перенос */
export function MyTrainings() {
  const { st, me, now, nowMs } = useApp();
  const upcoming = upcomingClientBookings(st, me!.id, nowMs);
  const history = pastClientBookings(st, me!.id, nowMs);
  const [tab, setTab] = useState<"upcoming" | "history">("upcoming");
  const [toCancel, setToCancel] = useState<Item | null>(null);
  const list = tab === "upcoming" ? upcoming : history;
  const late = toCancel ? isLateCancel(st, toCancel.session, now) : false;

  return (
    <>
      <PageHeader
        title="Мои тренировки"
        subtitle="Ваши записи и история посещений"
        action={<ButtonLink href="/client/book" size="sm">{t.actions.book}</ButtonLink>}
      />

      <Segmented
        label="Тренировки"
        value={tab}
        onChange={setTab}
        options={[
          { value: "upcoming", label: `Предстоящие · ${upcoming.length}` },
          { value: "history", label: `История · ${history.length}` },
        ]}
      />

      <Card className="mt-4" key={tab}>
        {list.length === 0 ? (
          <EmptyState icon={CalendarX2} title="Здесь пока пусто" />
        ) : (
          <div className="animate-fade-in">
            {list.map((item) => (
              <SessionRow
                key={item.booking.id}
                session={item.session}
                title={serviceName(st, item.session.serviceId)}
                meta={item.session.cancelled ? "отменена тренером" : undefined}
                right={
                  tab === "upcoming" ? (
                    <>
                      <StatusBadge status={item.booking.status} className="hidden sm:inline-flex" />
                      {!isLateCancel(st, item.session, now) && (
                        <ButtonLink href={`/client/book?reschedule=${item.booking.id}`} variant="outline" size="sm">
                          {t.actions.reschedule}
                        </ButtonLink>
                      )}
                      <Button variant="ghost" size="sm" onClick={() => setToCancel(item)}>
                        {t.actions.cancel}
                      </Button>
                    </>
                  ) : (
                    <>
                      {item.booking.lateCancel && <Pill>поздняя отмена</Pill>}
                      <StatusBadge status={item.booking.status} />
                    </>
                  )
                }
              />
            ))}
          </div>
        )}
      </Card>

      <Dialog open={!!toCancel} onClose={() => setToCancel(null)} title="Отменить запись?">
        {toCancel && (
          <div className="space-y-4">
            <p className="text-sm">
              {serviceName(st, toCancel.session.serviceId)}, {formatDayFull(toCancel.session.date)},{" "}
              {toCancel.session.start}–{endTime(toCancel.session.start, toCancel.session.durationMin)}
            </p>
            {late ? (
              <p className="rounded-xl border border-text/30 p-3 text-sm">
                До начала меньше {st.settings.cancelHours} ч. Отмена будет поздней: тренер может засчитать её как неявку, и
                тренировка спишется с абонемента.
              </p>
            ) : (
              <p className="text-sm text-muted">Отмена бесплатная — тренировка не спишется.</p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setToCancel(null)}>
                {t.actions.back}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  if (act((s) => cancelBooking(s, { bookingId: toCancel.booking.id, by: "client" }, now), "Запись отменена"))
                    setToCancel(null);
                }}
              >
                Да, отменить
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
