import { EmptyState } from "@/components/ui";
import { requireAdminPage } from "@/server/services/admin";
import { AdminHeader } from "../ui";
import { PlanEditor } from "./plans-editor";

export default async function AdminPlans() {
  const { supabase } = await requireAdminPage();
  // One plan for every restaurant: edit the default one.
  const { data } = await supabase.from("plans").select("*").order("is_default", { ascending: false }).order("sort").limit(1).maybeSingle();
  return (
    <div className="max-w-4xl">
      <AdminHeader title="Formule" subtitle="Le prix et le contenu de l'abonnement. Les changements s'appliquent tout de suite à tous les restaurants." />
      {data
        ? <PlanEditor plan={{ ...data, limits: data.limits as Record<string, number>, features: data.features as Record<string, boolean> }} />
        : <div className="rounded-xl border border-line bg-surface"><EmptyState icon="💳" title="Aucune formule" /></div>}
    </div>
  );
}
