import Link from "next/link";
import { IconExternal } from "@/components/icons";
import { BottomNav } from "@/components/dashboard/BottomNav";
import { OfflineBanner } from "@/components/dashboard/OfflineBanner";
import { getRestaurantContext } from "@/server/services/restaurant-context";

export default async function RestaurantDashboardLayout({ children, params }: { children: React.ReactNode; params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { restaurant, supportMode, memberships, supabase } = await getRestaurantContext(rid);
  // Every page an admin opens in someone else's dashboard is audited.
  if (supportMode) await supabase.rpc("log_admin_action", { p_restaurant: rid, p_action: "support.page_view" });
  return (
    <div className="min-h-dvh pb-24">
      {supportMode && (
        <div role="status" className="bg-warning px-4 py-2 text-center text-sm font-semibold text-white">
          Mode support — vous agissez sur « {restaurant.name} ». Actions journalisées.{" "}
          <Link href="/admin" className="underline">Quitter</Link>
        </div>
      )}
      <header className="sticky top-0 z-20 border-b border-line bg-canvas/95 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center gap-3 px-4 py-2">
          <Link href={memberships.length > 1 ? "/dashboard?liste=1" : `/dashboard/${rid}`} className="flex min-h-11 min-w-0 flex-1 items-center gap-2">
            <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-md text-sm font-extrabold text-white" style={{ background: restaurant.accent_color }}>
              {restaurant.name.charAt(0)}
            </span>
            <span className="truncate font-bold">{restaurant.name}</span>
          </Link>
          <a href={`/${restaurant.slug}`} target="_blank" rel="noopener" className="flex min-h-11 items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-accent-text">
            Voir mon menu <IconExternal size={16} />
          </a>
        </div>
      </header>
      <OfflineBanner />
      <main className="mx-auto max-w-md px-4 pt-5">{children}</main>
      <BottomNav rid={rid} />
    </div>
  );
}
