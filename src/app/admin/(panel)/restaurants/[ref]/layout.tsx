import { IconExternal } from "@/components/icons";
import { site } from "@/config/site";
import { getT } from "@/i18n/server";
import { imageUrl } from "@/lib/images";
import { startSupportSession } from "@/server/actions/admin";
import { Badge } from "../../ui";
import { loadAdminRestaurant } from "./data";
import { getActiveBranch } from "@/server/services/branches";
import { BranchSwitcher } from "@/components/dashboard/branches/BranchSwitcher";
import { branchMenuPath } from "@/lib/branch-menu";
import { RestaurantTabs } from "./tabs";
import { adminRestaurantPath } from "../../paths";

export default async function AdminRestaurantLayout({ children, params }: { children: React.ReactNode; params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const { r, paid, live, supabase } = await loadAdminRestaurant(ref);
  const loc = await getActiveBranch(supabase, r.id);
  const t = (await getT()).admin;
  const id = r.id;
  const base = adminRestaurantPath(r);
  return (
      <div>
        <div className="border-b border-line">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              {r.logo_path ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imageUrl(r.logo_path, 400)} alt="" width={48} height={48} className="size-12 shrink-0 rounded-xl border border-line object-cover" />
              ) : (
                <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-xl text-lg font-bold text-white" style={{ background: r.accent_color }}>{r.name.charAt(0).toUpperCase()}</span>
              )}
              <div className="min-w-0">
                <h1 className="flex flex-wrap items-center gap-2.5 text-xl font-semibold tracking-tight">
                  <span className="truncate">{r.name}</span>
                  {r.status === "suspended" ? <Badge tone="red">{t.state.suspended}</Badge> : live ? <Badge tone="green">{t.state.online}</Badge> : <Badge tone="grey">{t.state.offline}</Badge>}
                  {!paid && <Badge tone="amber">{t.state.unpaid}</Badge>}
                </h1>
                <p className="text-sm text-ink-muted"><span dir="ltr">{site.domain}/{r.slug}</span></p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {loc.multi && <BranchSwitcher rid={r.id} active={loc.active.slug} className="max-w-xs" branches={loc.branches.map(({ slug, name, is_main }) => ({ slug, name, is_main }))} />}
              <form action={startSupportSession.bind(null, id, "home")}>
                <button className="inline-flex h-9 items-center rounded-lg border border-line px-3.5 text-sm font-medium hover:bg-surface-muted" title={t.sheet.ownerViewHint}>{t.sheet.ownerView}</button>
              </form>
              <a href={`${live ? "" : "/apercu"}${branchMenuPath(r.slug, loc.active)}`} target="_blank" rel="noopener" title={live ? undefined : t.sheet.previewHint} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3.5 text-sm font-medium text-canvas hover:opacity-90">{live ? t.sheet.viewMenu : t.sheet.previewMenu} <IconExternal size={15} /></a>
            </div>
          </div>
          <div className="mt-4"><RestaurantTabs base={base} /></div>
        </div>
        <div className="pt-6 lg:pt-8">{children}</div>
      </div>
  );
}
