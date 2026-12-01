import { getT } from "@/i18n/server";
import { FormCard, FormSection } from "../../../ui";
import { PlanAndStatus, TransferOwner } from "../actions";
import { loadAdminRestaurant } from "../data";

export default async function AdminSettingsPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const { supabase, r } = await loadAdminRestaurant(ref);
  const id = r.id;
  const t = (await getT()).admin.settings;
  const { data: plans } = await supabase.from("plans").select("id, name, price_fcfa_monthly").order("sort");
  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <FormCard>
        <FormSection title={t.status} hint={t.statusHint}>
          <PlanAndStatus rid={id} status={r.status} planId={r.plan_id} plans={plans ?? []} />
        </FormSection>
      </FormCard>
      <FormCard>
        <FormSection title={t.transfer} hint={t.transferHint}>
          <div className="max-w-md"><TransferOwner rid={id} /></div>
        </FormSection>
      </FormCard>
    </div>
  );
}
