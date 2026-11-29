import { notFound } from "next/navigation";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Card } from "@/components/ui";
import { formatFCFA } from "@/lib/format";
import { startSupportSession } from "@/server/actions/admin";
import { requireAdminPage } from "@/server/services/admin";
import { formatCIPhone } from "@/lib/format";
import { AdminRestaurantActions, ResetPasswordButton } from "./actions";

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
  const support = startSupportSession.bind(null, id);
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={r.name} back="/admin" subtitle={<a href={`/${r.slug}`} target="_blank" rel="noopener" className="underline">/{r.slug}</a>} />
      <Card className="grid grid-cols-2 gap-3 p-4 text-sm">
        <div><p className="text-ink-muted">Statut</p><p className="font-bold">{r.status === "suspended" ? "Suspendu" : r.published ? "En ligne" : "Non publié"}</p></div>
        <div><p className="text-ink-muted">Formule</p><p className="font-bold">{plans?.find((p) => p.id === r.plan_id)?.name}</p></div>
        <div><p className="text-ink-muted">Créé le</p><p className="font-bold">{new Date(r.created_at).toLocaleDateString("fr-CI")}</p></div>
        <div><p className="text-ink-muted">WhatsApp</p><p className="font-bold">{r.whatsapp ?? "—"}</p></div>
      </Card>

      <form action={support}>
        <button className="min-h-12 w-full rounded-md bg-warning font-bold text-white">Ouvrir le tableau de bord (support, journalisé)</button>
      </form>

      <AdminRestaurantActions rid={id} status={r.status} planId={r.plan_id} plans={plans ?? []} />

      <Card className="p-4">
        <h2 className="mb-2 font-bold">Équipe</h2>
        <ul className="flex flex-col gap-1 text-sm">
          {(members ?? []).map((m) => {
            const p = profileOf.get(m.user_id);
            return (
              <li key={m.user_id} className="flex items-center justify-between gap-2">
                <span><strong>{m.role}</strong> · {p?.full_name ?? ""} {p?.email ?? (p?.phone ? formatCIPhone(p.phone) : m.user_id)}</span>
                <ResetPasswordButton rid={id} userId={m.user_id} />
              </li>
            );
          })}
          {(members ?? []).length === 0 && <li className="text-ink-muted">Aucun membre — transférez la propriété ci-dessus.</li>}
        </ul>
      </Card>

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
