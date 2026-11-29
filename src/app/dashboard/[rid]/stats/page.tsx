import Link from "next/link";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Card, EmptyState } from "@/components/ui";
import { cn } from "@/lib/cn";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { loadStats } from "@/server/services/stats";
import { BarChart } from "./bar-chart";

const nf = new Intl.NumberFormat("fr-FR");

export default async function StatsPage({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Promise<{ periode?: string }> }) {
  const { rid } = await params;
  const { periode } = await searchParams;
  const { supabase, restaurant: r } = await getRestaurantContext(rid);
  const plan = r.plan as { limits?: { stats_history_days?: number } } | null;
  const maxDays = plan?.limits?.stats_history_days ?? 7;
  const options = [7, 30, 90].filter((d) => d <= Math.max(7, maxDays));
  const range = options.includes(Number(periode)) ? Number(periode) : 7;
  const s = await loadStats(supabase, rid, range, r.timezone);
  const delta = s.previousViews > 0 ? Math.round(((s.totals.views - s.previousViews) / s.previousViews) * 100) : null;
  const conversion = s.totals.views > 0 ? Math.round((s.totals.whatsapp / s.totals.views) * 100) : 0;

  return (
    <>
      <PageHeader title="Statistiques" />
      <nav aria-label="Période" className="mb-4 flex gap-1 rounded-md bg-surface-muted p-1">
        {[7, 30, 90].map((d) => {
          const allowed = options.includes(d);
          const cls = cn("flex min-h-10 flex-1 items-center justify-center rounded-sm text-sm font-semibold", range === d ? "bg-surface shadow-card" : "text-ink-muted", !allowed && "opacity-50");
          return allowed
            ? <Link key={d} href={`/dashboard/${rid}/stats?periode=${d}`} aria-current={range === d ? "page" : undefined} className={cls}>{d} jours</Link>
            : <span key={d} className={cls} title="Formule Pro">{d} j · Pro</span>;
        })}
      </nav>

      {s.totals.views === 0 && s.previousViews === 0 ? (
        <Card><EmptyState icon="📊" title="Pas encore de visites" description="Partagez votre lien et posez vos QR codes sur les tables : les statistiques apparaîtront ici." /></Card>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-2">
            <Kpi label="Vues du menu" value={nf.format(s.totals.views)} sub={delta == null ? undefined : `${delta >= 0 ? "+" : ""}${delta} % vs période précédente`} tone={delta == null ? undefined : delta >= 0 ? "up" : "down"} />
            <Kpi label="Commandes WhatsApp" value={nf.format(s.totals.whatsapp)} sub={`${conversion} % des visites`} />
            <Kpi label="Plats consultés" value={nf.format(s.totals.dishViews)} />
            <Kpi label="Appels · Itinéraires" value={`${nf.format(s.totals.calls)} · ${nf.format(s.totals.maps)}`} />
          </div>

          <Card className="p-4">
            <h2 className="mb-3 font-bold">Vues par jour</h2>
            <BarChart data={s.days.map((d) => ({ label: d.day, value: d.views }))} />
          </Card>

          <Card className="p-4">
            <h2 className="mb-2 font-bold">Plats les plus consultés</h2>
            {s.topDishes.length === 0 ? <p className="text-sm text-ink-muted">Aucune donnée pour cette période.</p> : (
              <ol className="flex flex-col gap-2">
                {s.topDishes.map((d, i) => (
                  <li key={d.id} className="flex flex-col gap-1">
                    <div className="flex justify-between gap-3 text-sm"><span className="truncate font-semibold">{i + 1}. {d.name}</span><span className="tabular-nums text-ink-muted">{nf.format(d.views)}</span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-surface-muted" aria-hidden><div className="h-full rounded-full bg-accent" style={{ width: `${(d.views / s.topDishes[0]!.views) * 100}%` }} /></div>
                  </li>
                ))}
              </ol>
            )}
          </Card>

          {s.tables.length > 0 && (
            <Card className="p-4">
              <h2 className="mb-2 font-bold">Vues par table</h2>
              <ul className="grid grid-cols-3 gap-2">
                {s.tables.map((t) => (
                  <li key={t.label} className="rounded-md bg-surface-muted p-2 text-center"><p className="text-xs font-semibold text-ink-muted">Table {t.label}</p><p className="text-lg font-extrabold tabular-nums">{nf.format(t.views)}</p></li>
                ))}
              </ul>
            </Card>
          )}
          {maxDays < 90 && <p className="text-center text-sm text-ink-muted">Historique de {maxDays} jours avec votre formule. Passez à Pro pour 1 an d&apos;historique.</p>}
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
