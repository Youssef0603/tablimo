import type { UiLocale } from "@/config/site";
import { dictFor } from "@/i18n";

const fmts = (locale: UiLocale) => {
  const tag = locale === "ar" ? "ar-u-nu-latn" : "fr-FR";
  return {
    day: new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", timeZone: "UTC" }),
    wd: new Intl.DateTimeFormat(tag, { weekday: "narrow", timeZone: "UTC" }),
  };
};

/** Lightweight, accessible SVG bar chart (no chart library). */
export function BarChart({ data, locale = "fr" }: { data: { label: string; value: number }[]; locale?: UiLocale }) {
  const s = dictFor(locale).settings.stats;
  const { day: dayFmt, wd: wdFmt } = fmts(locale);
  const max = Math.max(1, ...data.map((d) => d.value));
  const W = 320, H = 140, gap = data.length > 30 ? 1 : 3;
  const bw = (W - gap * (data.length - 1)) / data.length;
  const every = data.length <= 7 ? 1 : data.length <= 30 ? 7 : 15;
  const fmt = (iso: string) => (data.length <= 7 ? wdFmt : dayFmt).format(new Date(`${iso}T00:00:00Z`));
  return (
    <figure>
      {/* SVG coordinates are not mirrored in RTL: time flows left to right in both languages. */}
      <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full" role="img" aria-label={s.chartLabel(max)}>
        <line x1="0" x2={W} y1={H} y2={H} stroke="var(--color-line)" />
        {data.map((d, i) => {
          const h = Math.max(d.value > 0 ? 2 : 0, (d.value / max) * (H - 16));
          const x = i * (bw + gap);
          return (
            <g key={d.label}>
              <rect x={x} y={H - h} width={bw} height={h} rx={Math.min(4, bw / 3)} fill="var(--accent)" opacity={i === data.length - 1 ? 1 : 0.75}>
                <title>{s.chartTip(dayFmt.format(new Date(`${d.label}T00:00:00Z`)), d.value)}</title>
              </rect>
              {((i % every === 0 && data.length - 1 - i >= Math.ceil(every / 2)) || i === data.length - 1) && (
                <text x={x + bw / 2} y={H + 13} textAnchor="middle" fontSize="10" fill="var(--color-ink-muted)">{fmt(d.label)}</text>
              )}
            </g>
          );
        })}
        <text x="0" y="10" fontSize="10" fill="var(--color-ink-muted)">{max}</text>
      </svg>
      <table className="sr-only">
        <caption>{s.perDay}</caption>
        <thead><tr><th>{s.day}</th><th>{s.viewsCol}</th></tr></thead>
        <tbody>{data.map((d) => <tr key={d.label}><td>{d.label}</td><td>{d.value}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}
