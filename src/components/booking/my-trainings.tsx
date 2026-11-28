"use client";

import { CalendarX2 } from "lucide-react";
import { useState } from "react";
import { SessionRow } from "@/components/schedule/session-row";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/misc";
import { Segmented } from "@/components/ui/segmented";
import { StatusBadge } from "@/components/ui/status-badge";
import { t } from "@/i18n";
import { endTime, formatDayFull } from "@/lib/date";
import type { Booking, Service, Session } from "@/lib/types";

export interface TrainingItem {
  booking: Booking;
  session: Session;
  service: Service;
}

/** Вкладки «Предстоящие / История» и окно отмены записи */
export function MyTrainings({ upcoming, history }: { upcoming: TrainingItem[]; history: TrainingItem[] }) {
  const [tab, setTab] = useState<"upcoming" | "history">("upcoming");
  const [toCancel, setToCancel] = useState<TrainingItem | null>(null);
  const list = tab === "upcoming" ? upcoming : history;

  return (
    <>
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
                service={item.service}
                right={
                  tab === "upcoming" ? (
                    <>
                      <StatusBadge status={item.booking.status} className="hidden sm:inline-flex" />
                      <Button variant="outline" size="sm" disabled title="Перенос появится на этапе 4">
                        {t.actions.reschedule}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setToCancel(item)}>
                        {t.actions.cancel}
                      </Button>
                    </>
                  ) : (
                    <StatusBadge status={item.booking.status} />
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
              {toCancel.service.name}, <span>{formatDayFull(toCancel.session.date)}</span>,{" "}
              {toCancel.session.start}–{endTime(toCancel.session.start, toCancel.session.durationMin)}
            </p>
            <p className="text-sm text-muted">
              Если до начала меньше 12 часов, тренер может засчитать отмену как неявку, и тренировка спишется с абонемента.
            </p>
            <p className="text-xs text-muted">{t.demo.notice}</p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setToCancel(null)}>
                {t.actions.back}
              </Button>
              <Button variant="outline" onClick={() => setToCancel(null)}>
                Да, отменить
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
