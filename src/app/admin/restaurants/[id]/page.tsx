import { notFound } from "next/navigation";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Card } from "@/components/ui";
import { formatFCFA } from "@/lib/format";
import { startSupportSession } from "@/server/actions/admin";
import { requireAdminPage } from "@/server/services/admin";
import { formatCIPhone } from "@/lib/format";
import { OwnerAccess } from "./access";
import { AdminRestaurantActions } from "./actions";
import { OnlineToggle } from "./online";

const METHOD: Record<string, string> = { wave: "Wave", orange_money: "Orange Money", mtn_momo: "MTN MoMo", moov_money: "Moov Money", cash: "Espèces", bank: "Virement", other: "Autre" };

export default async function AdminRestaurant({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdminPage();
  const [{ data: r }, { data: plans }, { data: subs }, { data: members }, { data: log }] = await Promise.all([
    supabase.from("restaurants").select("*").eq("id", id).maybeSingle(),
    supabase.from("plans").select("id, name, price_fcfa_monthly").order("sort"),
    supabase.from("subscriptions").select("*").eq("restaurant_id", id).order("created_at", { ascending: false }),
    supabase.from("memberships").select("role, user_id").eq("restaurant_id", id),
    supabase.from("audit_log").select("id, action, created_at, details").eq("restaurant_id", id).order("created_at", { ascending: false }).limit(20),
  ]);
  if (!r) notFound();
  const { data: profiles } = await supabase.from("profiles").select("id, email, phone, full_name").in("id", (members ?? []).map((m) => m.user_id));
  const profileOf = new Map((profiles ?? []).map((p) => [p.id, p]));
  // Same rule as the database: paid, with 3 days of grace.
  const graceLimit = new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10);
  const paid = (subs ?? []).some((s) => s.status === "active" && (!s.paid_until || s.paid_until >= graceLimit));
  const live = r.published && paid && r.status === "active";
  const EDIT = [["menu", "Plats et prix"], ["colors", "Couleurs, logo, photo"], ["info", "Infos et WhatsApp"], ["hours", "Horaires"], ["specials", "Menu du jour"], ["qr", "QR codes"]] as const;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={r.name} back="/admin" subtitle={<a href={`/${r.slug}`} target="_blank" rel="noopener" className="underline">/{r.slug}</a>} />
      <Card className="grid grid-cols-2 gap-3 p-4 text-sm">
        <div><p className="text-ink-muted">Statut</p><p className="font-bold">{r.status === "suspended" ? "Suspendu" : r.published ? "En ligne" : "Non publié"}</p></div>
        <div><p className="text-ink-muted">Formule</p><p className="font-bold">{plans?.find((p) => p.id === r.plan_id)?.name}</p></div>
        <div><p className="text-ink-muted">Créé le</p><p className="font-bold">{new Date(r.created_at).toLocaleDateString("fr-CI")}</p></div>
        <div><p className="text-ink-muted">WhatsApp</p><p className="font-bold">{r.whatsapp ?? "—"}</p></div>
      </Card>

      <Card className="flex flex-col gap-3 p-4">
        <h2 className="font-bold">1. Préparer le menu</h2>
        <div className="grid grid-cols-2 gap-2">
          {EDIT.map(([target, label]) => (
            <form key={target} action={startSupportSession.bind(null, id, target)}>
              <button className="min-h-12 w-full rounded-md bg-surface-muted px-3 text-sm font-bold">{label}</button>
            </form>
          ))}
        </div>
        <form action={startSupportSession.bind(null, id, "home")}>
          <button className="min-h-12 w-full rounded-md bg-warning font-bold text-white">Ouvrir le tableau de bord (support, journalisé)</button>
        </form>
      </Card>

      <Card className="flex flex-col gap-3 p-4">
        <h2 className="font-bold">2. Mettre en ligne</h2>
        <OnlineToggle rid={id} published={r.published} />
        <p role="status" className={live ? "rounded-md bg-success-soft p-3 text-sm font-semibold text-success" : "rounded-md bg-warning-soft p-3 text-sm font-semibold text-warning"}>
          {live ? "Les clients voient ce menu." : r.status !== "active" ? "Invisible : le restaurant est suspendu." : !paid ? "Invisible : enregistrez d'abord un paiement ci-dessous." : "Invisible : activez « Menu en ligne »."}
        </p>
      </Card>

      <Card className="flex flex-col gap-3 p-4">
        <h2 className="font-bold">3. Accès du propriétaire</h2>
        <ul className="flex flex-col gap-4 text-sm">
          {(members ?? []).map((m) => {
            const p = profileOf.get(m.user_id);
            return (
              <li key={m.user_id} className="flex flex-col gap-2">
                <span className="font-semibold">{p?.full_name ?? ""} {p?.phone ? formatCIPhone(p.phone) : p?.email ?? m.user_id}</span>
                <OwnerAccess rid={id} userId={m.user_id} restaurant={r.name} owner={{ email: p?.email ?? null, phone: p?.phone ?? null }} />
              </li>
            );
          })}
          {(members ?? []).length === 0 && <li className="text-ink-muted">Aucun propriétaire — ajoutez-le avec « Transférer la propriété » ci-dessous.</li>}
        </ul>
      </Card>

      <AdminRestaurantActions rid={id} status={r.status} planId={r.plan_id} plans={plans ?? []} />

      <Card className="p-4">
        <h2 className="mb-2 font-bold">Paiements</h2>
        {(subs ?? []).length === 0 ? <p className="text-sm text-ink-muted">Aucun paiement.</p> : (
          <ul className="flex flex-col gap-2 text-sm">
            {subs!.map((s) => (
              <li key={s.id} className="flex justify-between gap-3">
                <span>{s.plan_id} · {s.payment_method ? METHOD[s.payment_method] : "—"} {s.payment_reference ?? ""}<br /><span className="text-ink-muted">{s.status} · jusqu&apos;au {s.paid_until ? new Date(s.paid_until).toLocaleDateString("fr-CI") : "—"}</span></span>
                <span className="font-bold">{s.amount_fcfa != null ? formatFCFA(s.amount_fcfa) : ""}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="p-4">
        <h2 className="mb-2 font-bold">Journal</h2>
        <ul className="flex flex-col gap-1 text-sm">
          {(log ?? []).map((l) => <li key={l.id}><span className="text-ink-muted">{new Date(l.created_at).toLocaleString("fr-CI")}</span> · {l.action}</li>)}
          {(log ?? []).length === 0 && <li className="text-ink-muted">Rien pour l&apos;instant.</li>}
        </ul>
      </Card>
    </div>
  );
}
