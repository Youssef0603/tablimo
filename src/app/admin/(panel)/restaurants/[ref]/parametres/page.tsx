import { FormCard, FormSection } from "../../../ui";
import { PlanAndStatus, TransferOwner } from "../actions";
import { loadAdminRestaurant } from "../data";

export default async function AdminSettingsPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const { supabase, r } = await loadAdminRestaurant(ref);
  const id = r.id;
  const { data: plans } = await supabase.from("plans").select("id, name, price_fcfa_monthly").order("sort");
  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <FormCard>
        <FormSection title="Statut" hint="Un restaurant suspendu n'est plus visible, même s'il a payé (par exemple en cas de litige).">
          <PlanAndStatus rid={id} status={r.status} planId={r.plan_id} plans={plans ?? []} />
        </FormSection>
      </FormCard>
      <FormCard>
        <FormSection title="Changer de propriétaire" hint="Le nouveau propriétaire reçoit un mot de passe temporaire. L'ancien perd l'accès au restaurant.">
          <div className="max-w-md"><TransferOwner rid={id} /></div>
        </FormSection>
      </FormCard>
    </div>
  );
}
