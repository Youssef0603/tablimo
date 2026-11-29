import { PageHeader } from "@/components/dashboard/PageHeader";
import { loadEditableMenu } from "@/server/services/menu-admin";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { MenuEditor } from "./menu-editor";

export default async function MenuEditorPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { supabase } = await getRestaurantContext(rid);
  const menu = await loadEditableMenu(supabase, rid);
  const dishCount = menu.reduce((s, c) => s + c.dishes.length, 0);
  return (
    <>
      <PageHeader title="Mon menu" subtitle={`${menu.length} catégorie${menu.length > 1 ? "s" : ""} · ${dishCount} plat${dishCount > 1 ? "s" : ""}`} />
      <MenuEditor rid={rid} menu={menu} />
    </>
  );
}
