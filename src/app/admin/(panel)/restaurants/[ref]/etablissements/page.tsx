import { BranchesEditor } from "@/app/dashboard/[rid]/reglages/etablissements/branches-editor";
import { getT } from "@/i18n/server";
import { loadBranches } from "@/server/services/branches";
import { loadAdminRestaurant } from "../data";
import { adminRestaurantPath } from "../../../paths";

export default async function AdminBranchesPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const { supabase, r } = await loadAdminRestaurant(ref);
  const t = await getT();
  const branches = await loadBranches(supabase, r.id);
  const plan = r.plan as { limits?: { max_branches?: number } } | null;
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <p className="text-sm text-ink-muted">{t.settings.branches.subtitle}</p>
      <BranchesEditor rid={r.id} branches={branches} max={plan?.limits?.max_branches ?? 1} basePath={adminRestaurantPath(r, "/etablissements")} />
    </div>
  );
}
