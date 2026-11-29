import { requireAdminPage } from "@/server/services/admin";
import { PlansEditor } from "./plans-editor";

export default async function AdminPlans() {
  const { supabase } = await requireAdminPage();
  const { data } = await supabase.from("plans").select("*").order("sort");
  return (
    <>
      <h1 className="mb-1 text-2xl font-extrabold">Formules</h1>
      <p className="mb-4 text-sm text-ink-muted">Noms, prix, limites et fonctionnalités sont des données : aucun déploiement nécessaire pour les changer.</p>
      <PlansEditor plans={(data ?? []).map((p) => ({ ...p, limits: p.limits as Record<string, number>, features: p.features as Record<string, boolean> }))} />
    </>
  );
}
