import Link from "next/link";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Card, EmptyState } from "@/components/ui";
import { getT, getUiLocale } from "@/i18n/server";
import { cn } from "@/lib/cn";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { getActiveBranch } from "@/server/services/branches";
import { loadStats } from "@/server/services/stats";

export default async function StatsPage({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Promise<{ periode?: string; etablissement?: string }> }) {
  const { rid: ref } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const { periode, etablissement } = await searchParams;
  const [{ supabase, restaurant: r }, t, locale] = await Promise.all([getRestaurantContext(rid), getT(), getUiLocale()]);
  const s = t.settings.stats;
  const nf = new Intl.NumberFormat(locale === "ar" ? "ar-u-nu-latn" : "fr-FR");
  const plan = r.plan as { limits?: { stats_history_days?: number } } | null;
  const maxDays = plan?.limits?.stats_history_days ?? 7;
  const options = [7, 30, 90].filter((d) => d <= Math.max(7, maxDays));
  const range = options.includes(Number(periode)) ? Number(periode) : 7;
  // Default: the location picked at the top of the panel; "Tous" adds up every location.
  const loc = await getActiveBranch(supabase, rid);
  const branches = loc.branches;
  const multi = loc.multi;
  const current = !multi ? null : etablissement === "tous" ? null : branches.find((b) => b.slug === etablissement) ?? loc.active;
  // Counters store "" for the main location and the slug for the others.
  const st = await loadStats(supabase, rid, range, r.timezone, current ? (current.is_main ? "" : current.slug) : undefined);
  const href = (p: { periode?: number; etablissement?: string | null }) => {
    const q = new URLSearchParams();
    const per = p.periode ?? range;
    if (per !== 7) q.set("periode", String(per));
    const b = p.etablissement === undefined ? (current?.slug ?? (multi ? "tous" : null)) : p.etablissement ?? "tous";
    if (b && multi) q.set("etablissement", b);
    const qs = q.toString();
    return `${dash}/stats${qs ? `?${qs}` : ""}`;
  };
  const delta = st.previousViews > 0 ? Math.round(((st.totals.views - st.previousViews) / st.previousViews) * 100) : null;
  const conversion = st.totals.views > 0 ? Math.round((st.totals.whatsapp / st.totals.views) * 100) : 0;

  return (
    <>
      <PageHeader title={s.title} />
      <nav aria-label={s.period} className="mb-4 flex gap-1 rounded-md bg-surface-muted p-1">
        {[7, 30, 90].map((d) => {
          const allowed = options.includes(d);
          const cls = cn("flex min-h-10 flex-1 items-center justify-center rounded-sm text-sm font-semibold", range === d ? "bg-surface shadow-card" : "text-ink-muted", !allowed && "opacity-50");
          return allowed
            ? <Link key={d} href={href({ periode: d })} aria-current={range === d ? "page" : undefined} className={cls}>{s.days(d)}</Link>
            : <span key={d} className={cls} title={s.proTitle}>{s.proDays(d)}</span>;
        })}
      </nav>
      {multi && (
        <nav aria-label={s.branch} className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
          {[{ slug: null as string | null, name: s.allBranches }, ...branches.map((b) => ({ slug: b.slug as string | null, name: b.name }))].map((b) => {
            const on = (current?.slug ?? null) === b.slug;
            return (
              <Link key={b.slug ?? "all"} href={href({ etablissement: b.slug })} aria-current={on ? "page" : undefined}
                className={cn("inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold", on ? "bg-ink text-canvas" : "bg-surface-muted text-ink-muted")}>
                {b.name}
              </Link>
            );
          })}
        </nav>
      )}

      {st.totals.views === 0 && st.previousViews === 0 ? (
        <Card><EmptyState icon="📊" title={s.emptyTitle} description={s.emptyDesc} /></Card>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-2">
            <Kpi label={s.views} value={nf.format(st.totals.views)} sub={delta == null ? undefined : s.delta(`${delta >= 0 ? "+" : ""}${delta}`)} tone={delta == null ? undefined : delta >= 0 ? "up" : "down"} />
            <Kpi label={s.whatsapp} value={nf.format(st.totals.whatsapp)} sub={s.conversion(conversion)} />
            <Kpi label={s.dishViews} value={nf.format(st.totals.dishViews)} />
            <Kpi label={s.callsMaps} value={`${nf.format(st.totals.calls)} · ${nf.format(st.totals.maps)}`} />
          </div>

          <Card className="p-4">
            <h2 className="mb-2 font-bold">{s.top}</h2>
            {st.topDishes.length === 0 ? <p className="text-sm text-ink-muted">{s.noData}</p> : (
              <ol className="flex flex-col gap-2">
                {st.topDishes.map((d, i) => (
                  <li key={d.id} className="flex flex-col gap-1">
                    <div className="flex justify-between gap-3 text-sm"><span className="truncate font-semibold">{i + 1}. {d.name}</span><span className="tabular-nums text-ink-muted">{nf.format(d.views)}</span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-surface-muted" aria-hidden><div className="h-full rounded-full bg-accent" style={{ width: `${(d.views / st.topDishes[0]!.views) * 100}%` }} /></div>
                  </li>
                ))}
              </ol>
            )}
          </Card>

          {st.tables.length > 0 && (
            <Card className="p-4">
              <h2 className="mb-2 font-bold">{s.perTable}</h2>
              <ul className="grid grid-cols-3 gap-2">
                {st.tables.map((tb) => (
                  <li key={tb.label} className="rounded-md bg-surface-muted p-2 text-center"><p className="text-xs font-semibold text-ink-muted">{s.table(tb.label)}</p><p className="text-lg font-extrabold tabular-nums">{nf.format(tb.views)}</p></li>
                ))}
              </ul>
            </Card>
          )}
          {maxDays < 90 && <p className="text-center text-sm text-ink-muted">{s.history(maxDays)}</p>}
        </div>
      )}
    </>
  );
}

function Kpi({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "up" | "down" }) {
  return (
    <Card className="p-3">
      <p className="text-sm text-ink-muted">{label}</p>
      <p className="text-2xl font-extrabold tabular-nums">{value}</p>
      {sub && <p className={cn("text-xs font-semibold", tone === "up" ? "text-success" : tone === "down" ? "text-danger" : "text-ink-muted")}>{sub}</p>}
    </Card>
  );
}
