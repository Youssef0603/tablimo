import { PageHeader } from "@/components/dashboard/PageHeader";
import { getT } from "@/i18n/server";
import { loadEditableMenu } from "@/server/services/menu-admin";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { PriceList } from "./price-list";

export default async function QuickPricePage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid: ref } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const { supabase } = await getRestaurantContext(rid);
  const t = await getT();
  const menu = await loadEditableMenu(supabase, rid);
  return (
    <>
      <PageHeader title={t.menuEditor.price.title} back={`${dash}`} subtitle={t.menuEditor.price.subtitle} />
      <PriceList rid={rid} menu={menu} />
    </>
  );
}
