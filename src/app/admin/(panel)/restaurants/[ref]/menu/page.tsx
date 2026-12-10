import Link from "next/link";
import { BranchMenuScreen } from "@/components/dashboard/branches/BranchMenuScreen";
import { getT } from "@/i18n/server";
import { getActiveBranch, loadBranchPage } from "@/server/services/branches";
import { loadEditableMenu } from "@/server/services/menu-admin";
import { loadAdminRestaurant } from "../data";
import { adminRestaurantPath } from "../../../paths";
import { AdminMenu } from "./admin-menu";

export default async function AdminMenuPage({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ tous?: string }> }) {
  const { ref } = await params;
  const { tous } = await searchParams;
  const { supabase, r } = await loadAdminRestaurant(ref);
  const id = r.id;
  const base = adminRestaurantPath(r, "/menu");
  const [loc, t] = await Promise.all([getActiveBranch(supabase, id), getT()]);
  const s = t.settings.branches;
  if (loc.multi && !tous) {
    const data = (await loadBranchPage(supabase, id, loc.active.slug))!;
    return (
      <div className="mx-auto max-w-3xl">
        <BranchMenuScreen rid={id} data={data} links={{ newDish: `${base}/nouveau`, editAll: `${base}?tous=1`, dishPrefix: base }} />
      </div>
    );
  }
  const menu = await loadEditableMenu(supabase, id);
  return (
    <div className="flex flex-col gap-4">
      {loc.multi && (
        <div className="max-w-5xl rounded-lg border border-line bg-surface px-4 py-3 text-sm">
          <span className="text-ink-muted">{s.allBanner}</span>{" "}
          <Link href={base} className="font-semibold text-accent-text underline">{s.backToBranchMenu(loc.active.name)}</Link>
        </div>
      )}
      <AdminMenu rid={id} base={base} menu={menu} />
    </div>
  );
}
