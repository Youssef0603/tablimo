import type { UiLocale } from "@/config/site";
import { dictFor } from "@/i18n";

const fmts = (locale: UiLocale) => {
  const tag = locale === "ar" ? "ar-u-nu-latn" : locale === "en" ? "en-GB" : "fr-FR";
  return {
    day: new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", timeZone: "UTC" }),
    wd: new Intl.DateTimeFormat(tag, { weekday: "short", timeZone: "UTC" }),
  };
};

/** Round the top of the scale up to a friendly number, never below 4, so 1 view doesn't fill the chart. */
const niceMax = (v: number) => {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  return ([1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v)) ?? v;
};

/** Lightweight, accessible bar chart (HTML/CSS, no library). Fixed height: looks the same on phone and desktop. */
export function BarChart({ data, locale = "fr" }: { data: { label: string; value: number }[]; locale?: UiLocale }) {
  const s = dictFor(locale).settings.stats;
  const { day: dayFmt, wd: wdFmt } = fmts(locale);
  const real = Math.max(0, ...data.map((d) => d.value));
  const top = niceMax(real);
  const short = data.length <= 14;
  const every = data.length <= 14 ? 1 : data.length <= 31 ? 7 : 15;
  const date = (iso: string) => new Date(`${iso}T00:00:00Z`);
  const label = (iso: string) => (data.length <= 7 ? wdFmt : dayFmt).format(date(iso)).replace(".", "");

  return (
    <figure aria-label={s.chartLabel(real)}>
      {/* Time flows left to right in every language. */}
      <div dir="ltr" className="relative">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-5 bottom-6 flex flex-col justify-between">
          {[top, top / 2, 0].map((v) => (
            <div key={v} className="flex items-center gap-2">
              <span className="w-6 text-end text-[11px] tabular-nums text-ink-muted">{Number.isInteger(v) ? v : ""}</span>
              <span className={`h-px flex-1 ${v === 0 ? "bg-line" : "bg-line/60"}`} />
            </div>
          ))}
        </div>
        <ol aria-hidden className={`relative ms-8 flex h-48 items-end ${short ? "gap-2 sm:gap-4" : "gap-px sm:gap-0.5"}`}>
          {data.map((d, i) => {
            const today = i === data.length - 1;
            const pct = (d.value / top) * 100;
            return (
              <li key={d.label} title={s.chartTip(dayFmt.format(date(d.label)), d.value)} className="flex h-full min-w-0 flex-1 flex-col items-center">
                <div className="flex w-full flex-1 flex-col items-center justify-end pt-5 pb-0">
                  {short && d.value > 0 && <span className="mb-1 text-xs font-semibold tabular-nums text-ink">{d.value}</span>}
                  <div
                    className={`w-full ${short ? "max-w-10" : ""} rounded-t-md ${d.value > 0 ? "" : "bg-line/70"}`}
                    style={{ height: d.value > 0 ? `${Math.max(pct, 3)}%` : "2px", background: d.value > 0 ? "var(--accent)" : undefined, opacity: d.value > 0 && !today ? 0.7 : 1 }}
                  />
                </div>
                <span className={`mt-1.5 h-4.5 whitespace-nowrap text-[11px] leading-none ${today ? "font-bold text-ink" : "text-ink-muted"}`}>
                  {i % every === 0 || today ? label(d.label) : ""}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <table className="sr-only">
        <caption>{s.perDay}</caption>
        <thead><tr><th>{s.day}</th><th>{s.viewsCol}</th></tr></thead>
        <tbody>{data.map((d) => <tr key={d.label}><td>{d.label}</td><td>{d.value}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}
