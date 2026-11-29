const dayFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const wdFmt = new Intl.DateTimeFormat("fr-FR", { weekday: "narrow", timeZone: "UTC" });

/** Lightweight, accessible SVG bar chart (no chart library). */
export function BarChart({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const W = 320, H = 140, gap = data.length > 30 ? 1 : 3;
  const bw = (W - gap * (data.length - 1)) / data.length;
  const every = data.length <= 7 ? 1 : data.length <= 30 ? 7 : 15;
  const fmt = (iso: string) => (data.length <= 7 ? wdFmt : dayFmt).format(new Date(`${iso}T00:00:00Z`));
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full" role="img" aria-label={`Vues par jour, maximum ${max}`}>
        <line x1="0" x2={W} y1={H} y2={H} stroke="var(--color-line)" />
        {data.map((d, i) => {
          const h = Math.max(d.value > 0 ? 2 : 0, (d.value / max) * (H - 16));
          const x = i * (bw + gap);
          return (
            <g key={d.label}>
              <rect x={x} y={H - h} width={bw} height={h} rx={Math.min(4, bw / 3)} fill="var(--accent)" opacity={i === data.length - 1 ? 1 : 0.75}>
                <title>{`${dayFmt.format(new Date(`${d.label}T00:00:00Z`))} : ${d.value} vues`}</title>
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
        <caption>Vues par jour</caption>
        <thead><tr><th>Jour</th><th>Vues</th></tr></thead>
        <tbody>{data.map((d) => <tr key={d.label}><td>{d.label}</td><td>{d.value}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}
