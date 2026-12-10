import { PageHeader } from "@/components/dashboard/PageHeader";
import { BranchHours } from "@/components/dashboard/branches/BranchDetail";
import { getT } from "@/i18n/server";
import { getActiveBranch } from "@/server/services/branches";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { RequireRole } from "../require-role";
import { HoursForm } from "./form";

const slots = (rows: { weekday: number; opens_at: string; closes_at: string }[] | null) =>
  (rows ?? []).map((s) => ({ weekday: s.weekday, opens_at: s.opens_at.slice(0, 5), closes_at: s.closes_at.slice(0, 5) }));

export default async function HoursPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid: ref } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const [{ supabase, role }, t] = await Promise.all([getRestaurantContext(rid), getT()]);
  const loc = await getActiveBranch(supabase, rid);
  if (loc.other) {
    // Another location picked at the top: same hours as the main one, or its own.
    const { data } = await supabase.from("opening_hours").select("weekday, opens_at, closes_at").eq("restaurant_id", rid).eq("branch_id", loc.other.id).order("weekday").order("opens_at");
    return (
      <>
        <PageHeader title={`${t.settings.hours.title} · ${loc.other.name}`} back={`${dash}/reglages`} />
        <RequireRole role={role} min="manager">
          <BranchHours rid={rid} branchId={loc.other.id} initial={slots(data)} />
        </RequireRole>
      </>
    );
  }
  const { data } = await supabase.from("opening_hours").select("weekday, opens_at, closes_at").eq("restaurant_id", rid).is("branch_id", null).order("weekday").order("opens_at");
  return (
    <>
      <PageHeader title={t.settings.hours.title} back={`${dash}/reglages`} subtitle={t.settings.hours.subtitle} />
      <RequireRole role={role} min="manager">
        <HoursForm rid={rid} initial={slots(data)} />
      </RequireRole>
    </>
  );
}
