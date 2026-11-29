import { PageHeader } from "@/components/dashboard/PageHeader";
import { getT } from "@/i18n/server";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { RequireRole } from "../require-role";
import { BranchesEditor } from "./branches-editor";

export default async function BranchesPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const [{ supabase, role, restaurant }, t] = await Promise.all([getRestaurantContext(rid), getT()]);
  const { data } = await supabase.from("branches").select("id, name, address, phone, is_main").eq("restaurant_id", rid).order("is_main", { ascending: false }).order("position");
  const plan = restaurant.plan as { limits?: { max_branches?: number } } | null;
  return (
    <>
      <PageHeader title={t.settings.branches.title} back={`/dashboard/${rid}/reglages`} subtitle={t.settings.branches.subtitle} />
      <RequireRole role={role} min="manager">
        <BranchesEditor rid={rid} branches={data ?? []} max={plan?.limits?.max_branches ?? 1} />
      </RequireRole>
    </>
  );
}
