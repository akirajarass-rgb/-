import Link from "next/link";

/** Логотип: «стальной» знак + название */
export function Logo({ compact = false, href = "/" }: { compact?: boolean; href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5" aria-label="AKIRA FITNESS — на главную">
      <span className="steel inline-flex h-8 w-8 items-center justify-center rounded-lg text-sm font-black text-bg">
        A
      </span>
      <span className={compact ? "text-sm font-semibold tracking-[0.2em]" : "text-base font-semibold tracking-[0.2em]"}>
        AKIRA <span className="text-muted">FITNESS</span>
      </span>
    </Link>
  );
}
