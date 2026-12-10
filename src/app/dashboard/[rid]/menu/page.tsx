import Link from "next/link";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { BranchMenuScreen } from "@/components/dashboard/branches/BranchMenuScreen";
import { getT } from "@/i18n/server";
import { getActiveBranch, loadBranchPage } from "@/server/services/branches";
import { loadEditableMenu } from "@/server/services/menu-admin";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { MenuEditor } from "./menu-editor";

export default async function MenuEditorPage({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Promise<{ tous?: string }> }) {
  const { rid: ref } = await params;
  const { tous } = await searchParams;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const { supabase } = await getRestaurantContext(rid);
  const [t, loc] = await Promise.all([getT(), getActiveBranch(supabase, rid)]);
  const s = t.settings.branches;

  // Several locations: the menu at the location picked at the top (prices, sold out, hidden there).
  if (loc.multi && !tous) {
    const data = (await loadBranchPage(supabase, rid, loc.active.slug))!;
    return (
      <>
        <PageHeader title={t.myMenu} />
        <BranchMenuScreen rid={rid} data={data} links={{ newDish: `${dash}/menu/plat/nouveau`, editAll: `${dash}/menu?tous=1`, dishPrefix: `${dash}/menu/plat` }} />
      </>
    );
  }

  const menu = await loadEditableMenu(supabase, rid);
  const dishCount = menu.reduce((sum, c) => sum + c.dishes.length, 0);
  return (
    <>
      <PageHeader title={t.myMenu} back={loc.multi ? `${dash}/menu` : undefined} subtitle={t.menuEditor.editor.summary(menu.length, dishCount)} />
      {loc.multi && (
        <div className="mb-4 rounded-card border border-line bg-surface p-4 text-sm">
          <p className="text-ink-muted">{s.allBanner}</p>
          <Link href={`${dash}/menu`} className="mt-2 inline-block font-semibold text-accent-text underline">{s.backToBranchMenu(loc.active.name)}</Link>
        </div>
      )}
      <MenuEditor rid={rid} base={dash} menu={menu} categoryNamesAr={Object.fromEntries(menu.map((c) => [c.id, c.name_ar ?? ""]))} />
    </>
  );
}
