import { formatDayMonth } from "@/lib/date";

/**
 * Столбчатый график «Посещения по неделям».
 * Одна серия, поэтому легенда не нужна — её роль выполняет заголовок.
 * Подсказка с числом появляется при наведении или фокусе, подпись — только у текущей недели,
 * а под графиком есть таблица с теми же данными.
 */
export function WeeklyVisitsChart({ data }: { data: Array<{ weekStart: string; visits: number }> }) {
  const max = Math.max(1, ...data.map((d) => d.visits));
  const ticks = [0, Math.round(max / 2), max];

  return (
    <figure>
      <div className="relative flex h-48 gap-3 pl-8">
        {/* Сетка и ось — приглушённые */}
        <div className="pointer-events-none absolute inset-0 left-8 flex flex-col-reverse justify-between" aria-hidden>
          {ticks.map((v) => (
            <div key={v} className="relative border-t border-line/50">
              <span className="absolute -top-2 -left-8 w-6 text-right text-[11px] text-muted tabular-nums">{v}</span>
            </div>
          ))}
        </div>
        {data.map((d, i) => {
          const last = i === data.length - 1;
          return (
            <div
              key={d.weekStart}
              tabIndex={0}
              className="group relative flex flex-1 flex-col justify-end outline-none"
              aria-label={`Неделя с ${formatDayMonth(d.weekStart)}: ${d.visits} посещений`}
            >
              {/* Подсказка */}
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs whitespace-nowrap shadow-lg group-hover:block group-focus:block">
                <div className="text-muted">с {formatDayMonth(d.weekStart)}</div>
                <div className="font-semibold tabular-nums">{d.visits} посещений</div>
              </div>
              {last && (
                <span className="mb-1 text-center text-xs font-medium tabular-nums group-hover:invisible">{d.visits}</span>
              )}
              <div
                className={`w-full rounded-t-[4px] transition-all duration-300 group-hover:brightness-125 ${last ? "bg-accent" : "bg-accent/45"}`}
                style={{ height: `${(d.visits / max) * 100}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-3 pl-8 text-[11px] text-muted">
        {data.map((d) => (
          <span key={d.weekStart} className="flex-1 truncate text-center">
            {formatDayMonth(d.weekStart).replace(/ (\S{3})\S*$/, " $1")}
          </span>
        ))}
      </div>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-muted hover:text-text">Показать таблицей</summary>
        <table className="mt-2 w-full">
          <tbody>
            {data.map((d) => (
              <tr key={d.weekStart} className="border-b border-line/60 last:border-0">
                <td className="py-1.5 text-muted">Неделя с {formatDayMonth(d.weekStart)}</td>
                <td className="py-1.5 text-right tabular-nums">{d.visits}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
