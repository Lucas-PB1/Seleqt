import type { ChartItem } from "@/features/public-reports/lib/chart";

/** Barras horizontais em CSS puro (sem dependência), com valor formatado ao lado. */
export function ReportChart({
  items,
  title,
  formatValue,
}: {
  items: ChartItem[];
  title: string;
  formatValue: (value: number) => string;
}) {
  const max = Math.max(...items.map((item) => item.value), 0);

  if (items.length === 0 || max <= 0) {
    return (
      <p className="px-4 py-10 text-center text-sm text-[var(--rs-ink-muted)]">
        Não há valores positivos para exibir no gráfico.
      </p>
    );
  }

  return (
    <figure className="px-4 py-5 sm:px-5">
      <figcaption className="mb-4 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--rs-ink-muted)]">
        {title}
      </figcaption>
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.label}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-medium text-[var(--rs-ink)]">
                {item.label}
              </span>
              <span className="shrink-0 tabular-nums text-[var(--rs-ink-muted)]">
                {formatValue(item.value)}
              </span>
            </div>
            <div
              aria-hidden
              className="mt-1 h-2.5 overflow-hidden rounded-full bg-[var(--rs-surface-muted)]"
            >
              <div
                className="h-full rounded-full bg-[var(--rs-primary)]"
                style={{ width: `${Math.max((item.value / max) * 100, 1.5)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </figure>
  );
}
