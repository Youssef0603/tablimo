import { PageHeader } from "@/components/dashboard/PageHeader";
import { getT } from "@/i18n/server";
import { loadEditableMenu } from "@/server/services/menu-admin";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { MenuEditor } from "./menu-editor";

export default async function MenuEditorPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid: ref } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const { supabase } = await getRestaurantContext(rid);
  const [menu, t] = await Promise.all([loadEditableMenu(supabase, rid), getT()]);
  const dishCount = menu.reduce((s, c) => s + c.dishes.length, 0);
  return (
    <>
      <PageHeader title={t.myMenu} subtitle={t.menuEditor.editor.summary(menu.length, dishCount)} />
      <MenuEditor rid={rid} base={dash} menu={menu} categoryNamesAr={Object.fromEntries(menu.map((c) => [c.id, c.name_ar ?? ""]))} />
    </>
  );
}
