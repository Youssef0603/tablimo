import { PageHeader } from "@/components/dashboard/PageHeader";
import { Card } from "@/components/ui";
import { formatFCFA } from "@/lib/format";
import { getRestaurantContext } from "@/server/services/restaurant-context";

export default async function PlanPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { supabase, restaurant: r } = await getRestaurantContext(rid);
  const [{ data: plans }, { data: subs }] = await Promise.all([
    supabase.from("plans").select("*").eq("active", true).order("sort"),
    supabase.from("subscriptions").select("plan_id, status, paid_until").eq("restaurant_id", rid).order("paid_until", { ascending: false }).limit(1),
  ]);
  const sub = subs?.[0];
  const label: Record<string, string> = { max_dishes: "plats", max_photos: "photos", stats_history_days: "jours de statistiques", max_branches: "établissement(s)", max_table_codes: "QR codes de table", max_members: "membre(s) d'équipe" };
  return (
    <>
      <PageHeader title="Formule" back={`/dashboard/${rid}/reglages`} />
      <div className="flex flex-col gap-3">
        {(plans ?? []).map((p) => {
          const current = p.id === r.plan_id;
          const limits = p.limits as Record<string, number>;
          const features = p.features as Record<string, boolean>;
          return (
            <Card key={p.id} className={current ? "border-2 border-accent-text p-4" : "p-4"}>
              <div className="flex items-baseline justify-between">
                <h2 className="text-lg font-extrabold">{p.name}</h2>
                <p className="font-bold">{p.price_fcfa_monthly ? `${formatFCFA(p.price_fcfa_monthly)} / mois` : "Gratuit"}</p>
              </div>
              {current && <p className="text-sm font-semibold text-accent-text">Votre formule{sub?.paid_until ? ` · payée jusqu'au ${new Date(sub.paid_until).toLocaleDateString("fr-CI")}` : ""}</p>}
              <ul className="mt-3 flex flex-col gap-1 text-sm text-ink-muted">
                {Object.entries(limits).map(([k, v]) => label[k] && <li key={k}>• {v} {label[k]}</li>)}
                {features.remove_branding && <li>• Sans mention « Menu créé avec Tablimo »</li>}
                {features.table_qr && <li>• QR codes par table et statistiques par table</li>}
              </ul>
            </Card>
          );
        })}
        <p className="text-sm text-ink-muted">Pour changer de formule, payez par Wave ou Orange Money et envoyez-nous la référence sur WhatsApp : nous activons votre formule dans la journée.</p>
      </div>
    </>
  );
}
