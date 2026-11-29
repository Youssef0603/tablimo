import { PageHeader } from "@/components/dashboard/PageHeader";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { RequireRole } from "../require-role";
import { InfoForm } from "./form";

export default async function InfoPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { restaurant: r, role } = await getRestaurantContext(rid);
  return (
    <>
      <PageHeader title="Informations" back={`/dashboard/${rid}/reglages`} />
      <RequireRole role={role} min="manager">
        <InfoForm rid={rid} initial={{
          name: r.name, tagline_fr: r.tagline_fr ?? "", tagline_en: r.tagline_en ?? "", cuisine: r.cuisine ?? "",
          address: r.address ?? "", maps_url: r.maps_url ?? "", phone: r.phone ?? "", whatsapp: r.whatsapp ?? "",
        }} />
      </RequireRole>
    </>
  );
}
