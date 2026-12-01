import Link from "next/link";
import { EmptyState, fieldClass } from "@/components/ui";
import { IconPlus, IconSearch } from "@/components/icons";
import { cn } from "@/lib/cn";
import { formatCIPhone } from "@/lib/format";
import { getT } from "@/i18n/server";
import type { Dict } from "@/i18n";
import { requireAdminPage } from "@/server/services/admin";
import { adminRestaurantPath } from "./paths";
import { RefreshButton } from "./refresh";
import { AdminHeader, Badge, FilterChips, Pagination, iconButton, table } from "./ui";

const PER_PAGE = 20;

type Row = { status: string; published: boolean; subscription_active: boolean; paid_until: string | null };
function state(r: Row, t: Dict["admin"]["state"]) {
  if (r.status === "suspended") return <Badge tone="red">{t.suspended}</Badge>;
  if (r.published && r.subscription_active) return <Badge tone="green">{t.online}</Badge>;
  if (!r.subscription_active) return <Badge tone="amber">{t.unpaid}</Badge>;
  return <Badge tone="grey">{t.offline}</Badge>;
}

export default async function AdminRestaurants({ searchParams }: { searchParams: Promise<{ q?: string; f?: string; page?: string }> }) {
  const { supabase } = await requireAdminPage();
  const t = (await getT()).admin;
  const fmtDate = (d: string | null) => (d ? new Date(`${d.slice(0, 10)}T00:00:00Z`).toLocaleDateString(t.intl, { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }) : "—");
  const nf = new Intl.NumberFormat(t.intl);
  const { q = "", f = "all", page: pageParam } = await searchParams;
  const [{ data: rows, error }, { data: all }] = await Promise.all([
    supabase.rpc("admin_list_restaurants", { p_query: q, p_filter: f }),
    supabase.rpc("admin_list_restaurants", { p_query: "", p_filter: "all" }),
  ]);
  if (error) throw error;
  const list = rows ?? [];
  const everyone = all ?? [];
  const today = new Date().toISOString().slice(0, 10);
  const soon = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const counts: Record<string, number> = {
    all: everyone.length,
    paid: everyone.filter((r) => r.subscription_active).length,
    unpaid: everyone.filter((r) => !r.subscription_active).length,
    expiring: everyone.filter((r) => r.subscription_active && r.paid_until && r.paid_until <= soon && r.paid_until >= new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10)).length,
    unpublished: everyone.filter((r) => !r.published).length,
    suspended: everyone.filter((r) => r.status === "suspended").length,
  };
  const FILTERS = (["all", "paid", "unpaid", "expiring", "unpublished", "suspended"] as const).map((id) => [id, t.list.filters[id]] as const);
  const url = (o: { f?: string; page?: number }) => {
    const sp = new URLSearchParams();
    const ff = o.f ?? f;
    if (ff !== "all") sp.set("f", ff);
    if (q) sp.set("q", q);
    if (o.page && o.page > 1) sp.set("page", String(o.page));
    const s = sp.toString();
    return `/admin${s ? `?${s}` : ""}`;
  };
  const pages = Math.ceil(list.length / PER_PAGE);
  const page = Math.min(Math.max(Number(pageParam) || 1, 1), Math.max(pages, 1));
  const shown = list.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <>
      <AdminHeader eyebrow={t.nav.manage} title={t.nav.restaurants} subtitle={t.list.subtitle}
        kpi={{ value: nf.format(everyone.filter((r) => r.published && r.subscription_active && r.status !== "suspended").length), label: t.list.kpi }} />

      <p className="mb-2.5 text-sm font-semibold">{t.list.status}</p>
      <div className="mb-5">
        <FilterChips label={t.list.filterLabel} items={FILTERS.map(([id, label]) => ({ href: url({ f: id }), label, count: counts[id], active: f === id }))} />
      </div>

      <div className={table.card}>
        <div className={table.toolbar}>
          <form role="search" className="relative min-w-60 flex-1">
            <label htmlFor="q" className="sr-only">{t.list.search}</label>
            <IconSearch size={17} className="pointer-events-none absolute top-1/2 start-3.5 -translate-y-1/2 text-ink-subtle" />
            <input id="q" name="q" defaultValue={q} placeholder={t.list.searchPlaceholder} type="search" className={cn(fieldClass, "ps-10")} />
            {f !== "all" && <input type="hidden" name="f" value={f} />}
          </form>
          <Link href="/admin/restaurants/nouveau" aria-label={t.nav.newRestaurant} title={t.nav.newRestaurant} className={iconButton}><IconPlus size={18} /></Link>
          <RefreshButton />
        </div>

        {shown.length === 0 ? (
          <div className="border-t border-line"><EmptyState icon="🔍" title={t.list.emptyTitle} description={q || f !== "all" ? t.list.emptyFiltered : t.list.emptyFirst} /></div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className={table.table}>
                <thead className={table.thead}>
                  <tr>
                    <th className={table.th}>{t.list.cols.restaurant}</th>
                    <th className={table.th}>{t.list.cols.owner}</th>
                    <th className={table.th}>{t.list.cols.paidUntil}</th>
                    <th className={cn(table.th, "text-end")}>{t.list.cols.dishes}</th>
                    <th className={cn(table.th, "text-end")}>{t.list.cols.views}</th>
                    <th className={table.th}>{t.list.cols.state}</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={r.id} className={cn(table.tr, "relative")}>
                      <td className={table.td}>
                        <Link href={adminRestaurantPath(r)} className="font-semibold after:absolute after:inset-0">{r.name}</Link>
                        <p className="text-[13px] text-ink-muted"><span dir="ltr">/{r.slug}</span></p>
                      </td>
                      <td className={cn(table.td, "text-ink-muted")}><span dir="ltr">{r.owner_phone ? formatCIPhone(r.owner_phone) : r.owner_email ?? t.list.toComplete}</span></td>
                      <td className={cn(table.td, "tabular-nums", r.paid_until && r.paid_until < today && "text-danger")}>{fmtDate(r.paid_until)}</td>
                      <td className={cn(table.td, "text-end tabular-nums")}>{r.dishes}</td>
                      <td className={cn(table.td, "text-end tabular-nums")}>{nf.format(r.views_7d)}</td>
                      <td className={table.td}>{state(r, t.state)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-line border-t border-line md:hidden">
              {shown.map((r) => (
                <li key={r.id}>
                  <Link href={adminRestaurantPath(r)} className="flex items-center justify-between gap-3 px-4 py-3.5 active:bg-surface-muted">
                    <div className="min-w-0"><p className="truncate font-semibold">{r.name}</p><p className="text-[13px] text-ink-muted">{t.list.mobileLine(r.dishes, fmtDate(r.paid_until))}</p></div>
                    {state(r, t.state)}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
        <Pagination page={page} pages={pages} total={list.length} from={(page - 1) * PER_PAGE + 1} to={(page - 1) * PER_PAGE + shown.length} href={(p) => url({ page: p })} t={t.pagination} />
      </div>
    </>
  );
}
