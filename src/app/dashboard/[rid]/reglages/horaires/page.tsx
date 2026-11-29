import { PageHeader } from "@/components/dashboard/PageHeader";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { RequireRole } from "../require-role";
import { HoursForm } from "./form";

export default async function HoursPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { supabase, role } = await getRestaurantContext(rid);
  const { data } = await supabase.from("opening_hours").select("weekday, opens_at, closes_at").eq("restaurant_id", rid).is("branch_id", null).order("weekday").order("opens_at");
  return (
    <>
      <PageHeader title="Horaires" back={`/dashboard/${rid}/reglages`} subtitle="Affiche « Ouvert » ou « Fermé » sur votre menu." />
      <RequireRole role={role} min="manager">
        <HoursForm rid={rid} initial={(data ?? []).map((s) => ({ weekday: s.weekday, opens_at: s.opens_at.slice(0, 5), closes_at: s.closes_at.slice(0, 5) }))} />
      </RequireRole>
    </>
  );
}
