import { PageHeader } from "@/components/dashboard/PageHeader";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { RequireRole } from "../require-role";
import { BranchesEditor } from "./branches-editor";

export default async function BranchesPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { supabase, role, restaurant } = await getRestaurantContext(rid);
  const { data } = await supabase.from("branches").select("id, name, address, phone, is_main").eq("restaurant_id", rid).order("is_main", { ascending: false }).order("position");
  const plan = restaurant.plan as { limits?: { max_branches?: number } } | null;
  return (
    <>
      <PageHeader title="Établissements" back={`/dashboard/${rid}/reglages`} subtitle="Plusieurs adresses ? Elles s'affichent en bas de votre menu. Même menu partout." />
      <RequireRole role={role} min="manager">
        <BranchesEditor rid={rid} branches={data ?? []} max={plan?.limits?.max_branches ?? 1} />
      </RequireRole>
    </>
  );
}
