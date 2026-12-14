import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { menuTheme } from "@/lib/color";
import type { PublicMenu } from "@/lib/menu-types";
import { createUserClient } from "@/server/db/clients";
import { getUiLocale } from "@/i18n/server";

import { MenuView } from "../../[slug]/_components/MenuView";

const BANNER = {
  fr: "Aperçu — ce menu n'est pas encore en ligne, les clients ne le voient pas.",
  en: "Preview — this menu is not online yet, customers can't see it.",
  ar: "معاينة — هذه القائمة غير منشورة بعد، ولا يراها الزبائن.",
};

// Preview of a menu that is not online yet: platform admin and the restaurant's own account only
// (enforced by get_menu_preview in the database). Never cached, never indexed, not counted in the stats.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Aperçu du menu", robots: { index: false, follow: false } };

export default async function MenuPreviewPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const locale = await getUiLocale();
  const supabase = await createUserClient();
  const { data } = await supabase.rpc("get_menu_preview", { p_slug: slug.toLowerCase() });
  const menu = data as unknown as PublicMenu | null;
  if (!menu) notFound();
  const r = menu.restaurant;
  const theme = menuTheme(r.accent_color, r.menu_theme === "dark" ? "dark" : "light", r.menu_bg);
  const bg = theme.background || theme.mode === "dark" ? { color: theme.background ?? "#0c0c0e", mode: theme.mode } : null;
  return (
    <>
      {bg && <style>{`html,body{background:${bg.color};color-scheme:${bg.mode}}`}</style>}
      {/* Not pinned: it scrolls away, so it never covers the menu's sticky category bar. */}
      <div role="status" dir={locale === "ar" ? "rtl" : "ltr"} className="relative z-50 flex items-center justify-center gap-2 bg-ink px-4 py-2 text-center text-[13px] font-medium text-canvas">
        <span className="size-2 shrink-0 rounded-full bg-amber-400" aria-hidden />
        {BANNER[locale]}
      </div>
      <MenuView menu={menu} renderedOn={new Date().toISOString().slice(0, 10)} preview />
    </>
  );
}
