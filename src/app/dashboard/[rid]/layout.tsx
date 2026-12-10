import Link from "next/link";
import { IconExternal } from "@/components/icons";
import { Logo } from "@/components/brand/Logo";
import { BottomNav } from "@/components/dashboard/BottomNav";
import { OwnerSidebar } from "@/components/dashboard/OwnerSidebar";
import { LanguageSwitch } from "@/i18n/client";
import { OfflineBanner } from "@/components/dashboard/OfflineBanner";
import { imageUrl } from "@/lib/images";
import { branchMenuPath } from "@/lib/branch-menu";
import { getT } from "@/i18n/server";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { getActiveBranch } from "@/server/services/branches";
import { BranchSwitcher } from "@/components/dashboard/branches/BranchSwitcher";

export default async function RestaurantDashboardLayout({ children, params }: { children: React.ReactNode; params: Promise<{ rid: string }> }) {
  const { rid: ref } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const { restaurant, supportMode, memberships, supabase } = await getRestaurantContext(rid);
  const t = await getT();
  const loc = await getActiveBranch(supabase, rid);
  const switcher = (cls?: string) => loc.multi ? <BranchSwitcher rid={rid} active={loc.active.slug} className={cls} branches={loc.branches.map(({ slug, name, is_main }) => ({ slug, name, is_main }))} /> : null;
  // Every page an admin opens in someone else's dashboard is audited.
  if (supportMode) await supabase.rpc("log_admin_action", { p_restaurant: rid, p_action: "support.page_view" });
  const logo = restaurant.logo_path ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={imageUrl(restaurant.logo_path, 400)} alt="" width={36} height={36} className="size-9 shrink-0 rounded-xl object-cover" />
  ) : (
    <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl text-sm font-extrabold text-white" style={{ background: restaurant.accent_color }}>
      {restaurant.name.charAt(0)}
    </span>
  );
  const myMenu = (
    <a href={`${restaurant.published ? "" : "/apercu"}${branchMenuPath(restaurant.slug, loc.active)}`} target="_blank" rel="noopener" className="flex h-10 items-center gap-1.5 rounded-full bg-surface px-3.5 text-sm font-semibold shadow-card lg:rounded-lg lg:border lg:border-line lg:shadow-none lg:hover:bg-surface-muted">
      {t.myMenu} <IconExternal size={15} />
    </a>
  );
  return (
    <div className="min-h-dvh bg-surface-muted pb-28 lg:grid lg:grid-cols-[256px_minmax(0,1fr)] lg:pb-0">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-e border-line bg-surface lg:flex">
        <Link href={memberships.length > 1 ? "/dashboard?liste=1" : dash} className="flex h-16 items-center gap-2.5 border-b border-line px-5">
          {logo}<span className="truncate font-bold">{restaurant.name}</span>
        </Link>
        <div className="flex-1 overflow-y-auto px-4 py-5"><OwnerSidebar base={dash} /></div>
        <div className="flex flex-col gap-2 border-t border-line p-4">
          <Logo size={22} />
        </div>
      </aside>

      <div className="min-w-0">
      {supportMode && (
        <div role="status" className="bg-warning px-4 py-2 text-center text-sm font-semibold text-white">
          {t.supportMode(restaurant.name)}{" "}
          <Link href="/admin" className="underline">{t.quit}</Link>
        </div>
      )}
      {/* Desktop top bar */}
      <div className="sticky top-0 z-20 hidden h-16 items-center justify-end gap-3 border-b border-line bg-surface px-8 lg:flex">
        {switcher("me-auto max-w-xs")}
        <LanguageSwitch />
        {myMenu}
        <form action="/auth/signout" method="post">
          <button className="flex h-10 items-center rounded-lg px-3 text-sm font-medium text-ink-muted hover:bg-surface-muted hover:text-ink">{t.settings.hub.signOut}</button>
        </form>
      </div>
      <header className="sticky top-0 z-20 bg-surface-muted/85 backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-md items-center gap-3 px-4 py-2.5">
          <Link href={memberships.length > 1 ? "/dashboard?liste=1" : dash} className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5">
            {logo}
            <span className="truncate text-[17px] font-bold">{restaurant.name}</span>
          </Link>
          {myMenu}
        </div>
        {loc.multi && <div className="mx-auto max-w-md px-4 pb-2.5">{switcher("w-full")}</div>}
      </header>
      <OfflineBanner />
      <main className="owner-ui mx-auto max-w-md px-4 pt-3 lg:max-w-5xl lg:px-8 lg:pt-8 lg:pb-12">{children}</main>
      </div>
      <div className="lg:hidden"><BottomNav base={dash} /></div>
    </div>
  );
}
