import { PageHeader } from "@/components/dashboard/PageHeader";
import { site } from "@/config/site";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { frDate, loadSubscription } from "@/server/services/subscription";
import { SubscribePanel } from "./subscribe";

export default async function PlanPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { supabase, restaurant: r } = await getRestaurantContext(rid);
  const [{ data: plans }, sub] = await Promise.all([
    supabase.from("plans").select("id, name, price_fcfa_monthly, limits, features").eq("active", true).order("sort"),
    loadSubscription(supabase, rid),
  ]);
  return (
    <>
      <PageHeader title="Abonnement" back={`/dashboard/${rid}/reglages`} />
      <div className={sub.active ? "mb-5 rounded-card bg-success-soft p-4" : "mb-5 rounded-card bg-warning-soft p-4"}>
        {sub.active ? (
          <>
            <p className="font-bold text-success">Abonnement actif · {(plans ?? []).find((p) => p.id === r.plan_id)?.name}</p>
            <p className="text-sm">
              {sub.in_grace
                ? `Expiré le ${frDate(sub.paid_until!)} — votre menu reste en ligne encore ${sub.grace_days - Math.abs(sub.daysLeft ?? 0)} jour(s). Renouvelez maintenant.`
                : sub.paid_until ? `Payé jusqu'au ${frDate(sub.paid_until)}.` : "Sans date d'expiration."}
            </p>
          </>
        ) : (
          <>
            <p className="font-bold text-warning">Votre menu n&apos;est pas en ligne</p>
            <p className="text-sm">Choisissez une formule et payez par Wave ou Orange Money : votre menu est activé dès réception.</p>
          </>
        )}
      </div>
      <SubscribePanel
        restaurant={{ name: r.name, slug: r.slug, planId: r.plan_id }}
        menuUrl={`${site.domain}/${r.slug}`}
        plans={(plans ?? []).map((p) => ({ id: p.id, name: p.name, price: p.price_fcfa_monthly, limits: p.limits as Record<string, number>, features: p.features as Record<string, boolean> }))}
      />
    </>
  );
}
