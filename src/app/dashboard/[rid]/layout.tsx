import Link from "next/link";
import { IconExternal } from "@/components/icons";
import { BottomNav } from "@/components/dashboard/BottomNav";
import { OfflineBanner } from "@/components/dashboard/OfflineBanner";
import { imageUrl } from "@/lib/images";
import { getT } from "@/i18n/server";
import { getRestaurantContext } from "@/server/services/restaurant-context";

export default async function RestaurantDashboardLayout({ children, params }: { children: React.ReactNode; params: Promise<{ rid: string }> }) {
  const { rid: ref } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const { restaurant, supportMode, memberships, supabase } = await getRestaurantContext(rid);
  const t = await getT();
  // Every page an admin opens in someone else's dashboard is audited.
  if (supportMode) await supabase.rpc("log_admin_action", { p_restaurant: rid, p_action: "support.page_view" });
  return (
    <div className="min-h-dvh bg-surface-muted pb-28">
      {supportMode && (
        <div role="status" className="bg-warning px-4 py-2 text-center text-sm font-semibold text-white">
          {t.supportMode(restaurant.name)}{" "}
          <Link href="/admin" className="underline">{t.quit}</Link>
        </div>
      )}
      <header className="sticky top-0 z-20 bg-surface-muted/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-md items-center gap-3 px-4 py-2.5">
          <Link href={memberships.length > 1 ? "/dashboard?liste=1" : `${dash}`} className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5">
            {restaurant.logo_path ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageUrl(restaurant.logo_path, 400)} alt="" width={36} height={36} className="size-9 shrink-0 rounded-xl object-cover" />
            ) : (
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl text-sm font-extrabold text-white" style={{ background: restaurant.accent_color }}>
                {restaurant.name.charAt(0)}
              </span>
            )}
            <span className="truncate text-[17px] font-bold">{restaurant.name}</span>
          </Link>
          <a href={`/${restaurant.slug}`} target="_blank" rel="noopener" className="flex h-10 items-center gap-1.5 rounded-full bg-surface px-3.5 text-sm font-semibold shadow-card">
            {t.myMenu} <IconExternal size={15} />
          </a>
        </div>
      </header>
      <OfflineBanner />
      <main className="mx-auto max-w-md px-4 pt-3">{children}</main>
      <BottomNav base={dash} />
    </div>
  );
}
