import { PageHeader } from "@/components/dashboard/PageHeader";
import { getT } from "@/i18n/server";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { RequireRole } from "../require-role";
import { HoursForm } from "./form";

export default async function HoursPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid: ref } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const [{ supabase, role }, t] = await Promise.all([getRestaurantContext(rid), getT()]);
  const { data } = await supabase.from("opening_hours").select("weekday, opens_at, closes_at").eq("restaurant_id", rid).is("branch_id", null).order("weekday").order("opens_at");
  return (
    <>
      <PageHeader title={t.settings.hours.title} back={`${dash}/reglages`} subtitle={t.settings.hours.subtitle} />
      <RequireRole role={role} min="manager">
        <HoursForm rid={rid} initial={(data ?? []).map((s) => ({ weekday: s.weekday, opens_at: s.opens_at.slice(0, 5), closes_at: s.closes_at.slice(0, 5) }))} />
      </RequireRole>
    </>
  );
}
