import { PageHeader } from "@/components/dashboard/PageHeader";
import { getT } from "@/i18n/server";
import { loadBranches } from "@/server/services/branches";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { RequireRole } from "../require-role";
import { BranchesEditor } from "./branches-editor";

export default async function BranchesPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid: ref } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const [{ supabase, role, restaurant }, t] = await Promise.all([getRestaurantContext(rid), getT()]);
  const branches = await loadBranches(supabase, rid);
  const plan = restaurant.plan as { limits?: { max_branches?: number } } | null;
  return (
    <>
      <PageHeader title={t.settings.branches.title} back={`${dash}/reglages`} subtitle={t.settings.branches.subtitle} />
      <RequireRole role={role} min="manager">
        <BranchesEditor rid={rid} branches={branches} max={plan?.limits?.max_branches ?? 1} basePath={`${dash}/reglages/etablissements`} />
      </RequireRole>
    </>
  );
}
