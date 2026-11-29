import { PageHeader } from "@/components/dashboard/PageHeader";
import { loadEditableMenu } from "@/server/services/menu-admin";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { PriceList } from "./price-list";

export default async function QuickPricePage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { supabase } = await getRestaurantContext(rid);
  const menu = await loadEditableMenu(supabase, rid);
  return (
    <>
      <PageHeader title="Changer un prix" back={`/dashboard/${rid}`} subtitle="Touchez un plat pour modifier son prix." />
      <PriceList rid={rid} menu={menu} />
    </>
  );
}
