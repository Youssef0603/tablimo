import { Panel } from "../../../ui";
import { PlanAndStatus, TransferOwner } from "../actions";
import { loadAdminRestaurant } from "../data";

export default async function AdminSettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, r } = await loadAdminRestaurant(id);
  const { data: plans } = await supabase.from("plans").select("id, name, price_fcfa_monthly").order("sort");
  return (
    <div className="grid max-w-4xl items-start gap-6 lg:grid-cols-2">
      <Panel title="Statut et formule"><PlanAndStatus rid={id} status={r.status} planId={r.plan_id} plans={plans ?? []} /></Panel>
      <Panel title="Changer de propriétaire" description="Le nouveau propriétaire reçoit un mot de passe temporaire. L'ancien perd l'accès."><TransferOwner rid={id} /></Panel>
    </div>
  );
}
