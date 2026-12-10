import { PageHeader } from "@/components/dashboard/PageHeader";
import { getT } from "@/i18n/server";
import { BranchMenuScreen } from "@/components/dashboard/branches/BranchMenuScreen";
import { getActiveBranch, loadBranchPage } from "@/server/services/branches";
import { loadEditableMenu } from "@/server/services/menu-admin";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { AvailabilityList } from "./availability-list";

export default async function AvailabilityPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid: ref } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const { supabase } = await getRestaurantContext(rid);
  const t = await getT();
  // Several locations: prices and sold-out of the location picked at the top.
  const loc = await getActiveBranch(supabase, rid);
  if (loc.multi) {
    const data = (await loadBranchPage(supabase, rid, loc.active.slug))!;
    return (
      <>
        <PageHeader title={t.menuEditor.availability.title} back={`${dash}`} />
        <BranchMenuScreen rid={rid} data={data} links={{ newDish: `${dash}/menu/plat/nouveau`, editAll: `${dash}/menu?tous=1`, dishPrefix: `${dash}/menu/plat` }} />
      </>
    );
  }
  const menu = await loadEditableMenu(supabase, rid);
  return (
    <>
      <PageHeader title={t.menuEditor.availability.title} back={`${dash}`} subtitle={t.menuEditor.availability.subtitle} />
      <AvailabilityList rid={rid} menu={menu} />
    </>
  );
}
