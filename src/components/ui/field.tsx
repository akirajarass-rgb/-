import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/format";

const control =
  "h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-text placeholder:text-muted/60 transition-colors outline-none hover:border-muted/50 focus:border-accent";

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm text-muted">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted/80">{hint}</span>}
    </label>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(control, "appearance-none pr-8", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(control, "h-auto min-h-24 py-3", className)} {...props} />;
}

export function Switch({
  defaultChecked,
  checked,
  onChange,
  label,
  name,
}: {
  defaultChecked?: boolean;
  checked?: boolean;
  onChange?: (v: boolean) => void;
  label: string;
  name?: string;
}) {
  return (
    <label className="relative inline-flex shrink-0 cursor-pointer items-center">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        checked={checked}
        onChange={onChange ? (e) => onChange(e.target.checked) : undefined}
        className="peer sr-only"
        aria-label={label}
      />
      <span className="h-6 w-11 rounded-full border border-line bg-surface transition-colors peer-checked:border-accent peer-checked:bg-accent/30" />
      <span className="absolute left-1 h-4 w-4 rounded-full bg-muted transition-all peer-checked:translate-x-5 peer-checked:bg-text" />
    </label>
  );
}
