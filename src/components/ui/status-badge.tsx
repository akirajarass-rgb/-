import { t } from "@/i18n";
import { cn } from "@/lib/format";
import type { BookingStatus } from "@/lib/types";

type Status = BookingStatus | "available" | "full";

/*
  Палитра монохромная, поэтому статусы различаются не цветом, а формой:
  заливкой, рамкой, пунктиром и зачёркиванием. Так они читаются и при дальтонизме.
*/
const styles: Record<Status, string> = {
  available: "border border-dashed border-accent/70 text-accent",
  booked: "border border-accent/60 text-text",
  confirmed: "steel text-bg font-semibold",
  completed: "bg-line text-text",
  cancelled: "text-muted line-through decoration-muted/70 border border-line",
  no_show: "border border-line text-muted italic",
  full: "bg-surface text-muted border border-line",
};

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full px-2.5 text-xs whitespace-nowrap",
        styles[status],
        className,
      )}
    >
      {t.status[status]}
    </span>
  );
}

export function Pill({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-6 items-center rounded-full bg-surface px-2.5 text-xs text-muted", className)}>
      {children}
    </span>
  );
}
