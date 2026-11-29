import { PageHeader } from "@/components/dashboard/PageHeader";
import { loadEditableMenu } from "@/server/services/menu-admin";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { AvailabilityList } from "./availability-list";

export default async function AvailabilityPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { supabase } = await getRestaurantContext(rid);
  const menu = await loadEditableMenu(supabase, rid);
  return (
    <>
      <PageHeader title="Disponibilité" back={`/dashboard/${rid}`} subtitle="Désactivez un plat épuisé : il reste visible, marqué « Épuisé »." />
      <AvailabilityList rid={rid} menu={menu} />
    </>
  );
}
