import { PageHeader } from "@/components/dashboard/PageHeader";
import { site } from "@/config/site";
import { getT, getUiLocale } from "@/i18n/server";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { frDate, loadSubscription } from "@/server/services/subscription";
import { SubscribePanel } from "./subscribe";

const localDate = (iso: string, tag: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(tag, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default async function PlanPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid: ref } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const [{ supabase, restaurant: r }, t, locale] = await Promise.all([getRestaurantContext(rid), getT(), getUiLocale()]);
  const s = t.settings.plan;
  const date = (iso: string) => (locale === "fr" ? frDate(iso) : localDate(iso, locale === "ar" ? "ar-u-nu-latn" : "en-GB"));
  const [{ data: plans }, sub] = await Promise.all([
    supabase.from("plans").select("id, name, price_fcfa_monthly, price_fcfa_yearly, limits, features").eq("active", true).order("sort"),
    loadSubscription(supabase, rid),
  ]);
  return (
    <>
      <PageHeader title={s.title} back={`${dash}/reglages`} />
      <div className={sub.active ? "mb-5 rounded-card bg-success-soft p-4" : "mb-5 rounded-card bg-warning-soft p-4"}>
        {sub.active ? (
          <>
            <p className="font-bold text-success">{s.active((plans ?? []).find((p) => p.id === r.plan_id)?.name ?? "")}</p>
            <p className="text-sm">
              {sub.in_grace
                ? s.grace(date(sub.paid_until!))
                : sub.paid_until ? s.paidUntil(date(sub.paid_until)) : s.noExpiry}
            </p>
          </>
        ) : (
          <>
            <p className="font-bold text-warning">{s.offline}</p>
            <p className="text-sm">{s.offlineHint}</p>
          </>
        )}
      </div>
      <SubscribePanel
        restaurant={{ name: r.name, slug: r.slug, planId: r.plan_id }}
        menuUrl={`${site.domain}/${r.slug}`}
        plans={(plans ?? []).map((p) => ({ id: p.id, name: p.name, price: p.price_fcfa_monthly, yearly: p.price_fcfa_yearly, limits: p.limits as Record<string, number>, features: p.features as Record<string, boolean> }))}
      />
    </>
  );
}
