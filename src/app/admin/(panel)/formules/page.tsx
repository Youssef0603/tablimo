import { requireAdminPage } from "@/server/services/admin";
import { AdminHeader } from "../ui";
import { PlansEditor } from "./plans-editor";

export default async function AdminPlans() {
  const { supabase } = await requireAdminPage();
  const { data } = await supabase.from("plans").select("*").order("sort");
  return (
    <>
      <AdminHeader title="Formule" subtitle="Prix, limites et fonctionnalités. Les changements s'appliquent tout de suite." />
      <PlansEditor plans={(data ?? []).map((p) => ({ ...p, limits: p.limits as Record<string, number>, features: p.features as Record<string, boolean> }))} />
    </>
  );
}
