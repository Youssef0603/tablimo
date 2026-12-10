import { PageHeader } from "@/components/dashboard/PageHeader";
import { InfoForm as BranchInfoForm } from "@/components/dashboard/branches/BranchDetail";
import { getT } from "@/i18n/server";
import { getActiveBranch } from "@/server/services/branches";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { RequireRole } from "../require-role";
import { InfoForm } from "./form";

export default async function InfoPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid: ref } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const [{ restaurant: r, role, supabase }, t] = await Promise.all([getRestaurantContext(rid), getT()]);
  const loc = await getActiveBranch(supabase, rid);
  if (loc.other) {
    // Another location picked at the top: its own address, phone, WhatsApp and Maps link.
    const main = loc.branches.find((b) => b.is_main);
    return (
      <>
        <PageHeader title={`${t.settings.info.title} · ${loc.other.name}`} back={`${dash}/reglages`} />
        <RequireRole role={role} min="manager">
          <BranchInfoForm rid={rid} branch={loc.other} links={{ list: `${dash}/reglages/etablissements`, mainInfo: `${dash}/reglages/infos`, mainHours: `${dash}/reglages/horaires` }} />
          {main && <p className="mt-4 text-sm text-ink-muted">{t.settings.branches.restaurantWideNote(main.name)}</p>}
        </RequireRole>
      </>
    );
  }
  return (
    <>
      <PageHeader title={t.settings.info.title} back={`${dash}/reglages`} />
      <RequireRole role={role} min="manager">
        <InfoForm rid={rid} initial={{
          name: r.name, tagline_fr: r.tagline_fr ?? "", tagline_en: r.tagline_en ?? "", tagline_ar: r.tagline_ar ?? "", cuisine: r.cuisine ?? "",
          address: r.address ?? "", maps_url: r.maps_url ?? "", phone: r.phone ?? "", whatsapp: r.whatsapp ?? "",
        }} />
      </RequireRole>
    </>
  );
}
