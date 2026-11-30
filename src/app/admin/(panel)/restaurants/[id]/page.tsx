import { notFound } from "next/navigation";
import { IconExternal } from "@/components/icons";
import { formatCIPhone, formatFCFA } from "@/lib/format";
import { startSupportSession } from "@/server/actions/admin";
import { requireAdminPage } from "@/server/services/admin";
import { AdminHeader, Badge, Panel } from "../../ui";
import { OwnerAccess } from "./access";
import { AdminRestaurantActions } from "./actions";
import { OnlineToggle } from "./online";

const METHOD: Record<string, string> = { wave: "Wave", orange_money: "Orange Money", mtn_momo: "MTN MoMo", moov_money: "Moov Money", cash: "Espèces", bank: "Virement", other: "Autre" };
const EDIT = [
  ["menu", "Plats et prix", "Catégories, plats, photos"],
  ["colors", "Couleurs et photos", "Logo, couverture, couleurs"],
  ["info", "Infos", "Adresse, WhatsApp, téléphone"],
  ["hours", "Horaires", "Jours et heures d'ouverture"],
  ["specials", "Menu du jour", "Plats mis en avant"],
  ["qr", "QR codes", "Chevalets à imprimer"],
] as const;
const day = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });

export default async function AdminRestaurant({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdminPage();
  const [{ data: r }, { data: plans }, { data: subs }, { data: members }, { data: log }, { count: dishes }] = await Promise.all([
    supabase.from("restaurants").select("*").eq("id", id).maybeSingle(),
    supabase.from("plans").select("id, name, price_fcfa_monthly").order("sort"),
    supabase.from("subscriptions").select("*").eq("restaurant_id", id).order("created_at", { ascending: false }),
    supabase.from("memberships").select("role, user_id").eq("restaurant_id", id),
    supabase.from("audit_log").select("id, action, created_at").eq("restaurant_id", id).order("created_at", { ascending: false }).limit(15),
    supabase.from("dishes").select("*", { count: "exact", head: true }).eq("restaurant_id", id),
  ]);
  if (!r) notFound();
  const { data: profiles } = await supabase.from("profiles").select("id, email, phone, full_name").in("id", (members ?? []).map((m) => m.user_id));
  const profileOf = new Map((profiles ?? []).map((p) => [p.id, p]));
  // Same rule as the database: paid, with 3 days of grace.
  const graceLimit = new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10);
  const active = (subs ?? []).filter((s) => s.status === "active" && (!s.paid_until || s.paid_until >= graceLimit));
  const paid = active.length > 0;
  const paidUntil = active.map((s) => s.paid_until).filter(Boolean).sort().at(-1) ?? null;
  const live = r.published && paid && r.status === "active";
  const reason = live ? "Les clients voient ce menu." : r.status !== "active" ? "Invisible : le restaurant est suspendu." : !paid ? "Invisible : enregistrez d'abord un paiement." : "Invisible : activez « Menu en ligne ».";

  return (
    <>
      <AdminHeader back="/admin"
        title={<span className="flex flex-wrap items-center gap-3">{r.name} {r.status === "suspended" ? <Badge tone="red">Suspendu</Badge> : live ? <Badge tone="green">En ligne</Badge> : !paid ? <Badge tone="amber">Impayé</Badge> : <Badge tone="grey">Pas en ligne</Badge>}</span>}
        subtitle={<>{dishes ?? 0} plats · {paidUntil ? `payé jusqu'au ${day(paidUntil)}` : "aucun paiement"} · créé le {day(r.created_at)}</>}
        actions={<a href={`/${r.slug}`} target="_blank" rel="noopener" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-semibold hover:border-line-strong">Voir le menu <IconExternal size={16} /></a>} />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-5">
          <Panel title="Préparer le menu" description="Ouvre l'écran du restaurant en mode support (chaque ouverture est journalisée).">
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {EDIT.map(([target, label, hint]) => (
                <form key={target} action={startSupportSession.bind(null, id, target)}>
                  <button className="flex h-full w-full flex-col items-start rounded-lg border border-line px-4 py-3 text-start hover:border-line-strong hover:bg-surface-muted">
                    <span className="font-semibold">{label}</span>
                    <span className="text-sm text-ink-muted">{hint}</span>
                  </button>
                </form>
              ))}
            </div>
          </Panel>

          <Panel title="Paiements">
            {(subs ?? []).length === 0 ? <p className="text-sm text-ink-muted">Aucun paiement pour l&apos;instant.</p> : (
              <div className="-mx-5 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-xs font-semibold tracking-wide text-ink-muted uppercase"><th className="px-5 py-2 text-start">Date</th><th className="px-5 py-2 text-start">Moyen</th><th className="px-5 py-2 text-start">Jusqu&apos;au</th><th className="px-5 py-2 text-end">Montant</th></tr></thead>
                  <tbody className="divide-y divide-line">
                    {subs!.map((s) => (
                      <tr key={s.id}>
                        <td className="px-5 py-2.5 whitespace-nowrap">{day(s.created_at)}</td>
                        <td className="px-5 py-2.5">{s.payment_method ? METHOD[s.payment_method] : "—"} <span className="text-ink-muted">{s.payment_reference ?? ""}</span></td>
                        <td className="px-5 py-2.5 whitespace-nowrap">{s.paid_until ? day(s.paid_until) : "—"}</td>
                        <td className="px-5 py-2.5 text-end font-semibold whitespace-nowrap tabular-nums">{s.amount_fcfa != null ? formatFCFA(s.amount_fcfa) : ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel title="Historique">
            <ul className="flex flex-col gap-2 text-sm">
              {(log ?? []).map((l) => <li key={l.id} className="flex gap-3"><span className="shrink-0 text-ink-muted tabular-nums">{new Date(l.created_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</span><span>{l.action}</span></li>)}
              {(log ?? []).length === 0 && <li className="text-ink-muted">Rien pour l&apos;instant.</li>}
            </ul>
          </Panel>
        </div>

        <div className="flex flex-col gap-5">
          <Panel title="Mise en ligne">
            <OnlineToggle rid={id} published={r.published} />
            <p role="status" className={live ? "mt-3 rounded-lg bg-success-soft p-3 text-sm font-semibold text-success" : "mt-3 rounded-lg bg-warning-soft p-3 text-sm font-semibold text-warning"}>{reason}</p>
          </Panel>

          <Panel title="Accès du propriétaire">
            <ul className="flex flex-col gap-4 text-sm">
              {(members ?? []).map((m) => {
                const p = profileOf.get(m.user_id);
                return (
                  <li key={m.user_id} className="flex flex-col gap-3">
                    <span className="font-semibold">{p?.full_name ?? ""} {p?.phone ? formatCIPhone(p.phone) : p?.email ?? m.user_id}</span>
                    <OwnerAccess rid={id} userId={m.user_id} restaurant={r.name} owner={{ email: p?.email ?? null, phone: p?.phone ?? null }} />
                  </li>
                );
              })}
              {(members ?? []).length === 0 && <li className="text-ink-muted">Aucun propriétaire. Ajoutez-le avec « Changer de propriétaire » ci-dessous.</li>}
            </ul>
          </Panel>

          <AdminRestaurantActions rid={id} status={r.status} planId={r.plan_id} plans={plans ?? []} />
        </div>
      </div>
    </>
  );
}
