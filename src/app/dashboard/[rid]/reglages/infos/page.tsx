import { PageHeader } from "@/components/dashboard/PageHeader";
import { getT } from "@/i18n/server";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { RequireRole } from "../require-role";
import { InfoForm } from "./form";

export default async function InfoPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid: ref } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const [{ restaurant: r, role }, t] = await Promise.all([getRestaurantContext(rid), getT()]);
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
