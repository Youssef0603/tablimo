import { PageHeader } from "@/components/dashboard/PageHeader";
import { getT } from "@/i18n/server";
import { loadEditableMenu } from "@/server/services/menu-admin";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { AvailabilityList } from "./availability-list";

export default async function AvailabilityPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid: ref } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const { supabase } = await getRestaurantContext(rid);
  const t = await getT();
  const menu = await loadEditableMenu(supabase, rid);
  return (
    <>
      <PageHeader title={t.menuEditor.availability.title} back={`${dash}`} subtitle={t.menuEditor.availability.subtitle} />
      <AvailabilityList rid={rid} menu={menu} />
    </>
  );
}
