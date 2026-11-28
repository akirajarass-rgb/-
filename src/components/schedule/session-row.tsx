import type { ReactNode } from "react";
import { endTime, formatDayFull } from "@/lib/date";
import type { Session } from "@/lib/types";

/** Строка тренировки: время, направление, дата, справа — статус или кнопки */
export function SessionRow({
  session,
  title,
  showDate = true,
  meta,
  right,
}: {
  session: Session;
  title: ReactNode;
  showDate?: boolean;
  meta?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line/60 py-3.5 last:border-0">
      <div className="w-14 shrink-0 tabular-nums">
        <div className="font-semibold">{session.start}</div>
        <div className="text-xs text-muted">{endTime(session.start, session.durationMin)}</div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{title}</div>
        <div className="truncate text-sm text-muted">
          {showDate && <span>{formatDayFull(session.date)} · </span>}
          {session.durationMin} мин{meta && <> · {meta}</>}
        </div>
      </div>
      {right && <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">{right}</div>}
    </div>
  );
}
