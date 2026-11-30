import Link from "next/link";
import { EmptyState, fieldClass } from "@/components/ui";
import { IconPlus, IconSearch } from "@/components/icons";
import { cn } from "@/lib/cn";
import { formatCIPhone } from "@/lib/format";
import { requireAdminPage } from "@/server/services/admin";
import { adminRestaurantPath } from "./paths";
import { RefreshButton } from "./refresh";
import { AdminHeader, Badge, FilterChips, Pagination, iconButton, table } from "./ui";

const PER_PAGE = 20;
const fmtDate = (d: string | null) => (d ? new Date(`${d.slice(0, 10)}T00:00:00Z`).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }) : "—");
const nf = new Intl.NumberFormat("fr-FR");

type Row = { status: string; published: boolean; subscription_active: boolean; paid_until: string | null };
function state(r: Row) {
  if (r.status === "suspended") return <Badge tone="red">Suspendu</Badge>;
  if (r.published && r.subscription_active) return <Badge tone="green">En ligne</Badge>;
  if (!r.subscription_active) return <Badge tone="amber">Impayé</Badge>;
  return <Badge tone="grey">Pas en ligne</Badge>;
}

export default async function AdminRestaurants({ searchParams }: { searchParams: Promise<{ q?: string; f?: string; page?: string }> }) {
  const { supabase } = await requireAdminPage();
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
  const FILTERS = [["all", "Tous"], ["paid", "À jour"], ["unpaid", "Impayés"], ["expiring", "Expire sous 7 j"], ["unpublished", "Pas en ligne"], ["suspended", "Suspendus"]] as const;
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
      <AdminHeader eyebrow="Gestion" title="Restaurants" subtitle="Créez, remplissez et mettez en ligne les menus de vos clients."
        kpi={{ value: nf.format(everyone.filter((r) => r.published && r.subscription_active && r.status !== "suspended").length), label: "Menus en ligne" }} />

      <p className="mb-2.5 text-sm font-semibold">Statut</p>
      <div className="mb-5">
        <FilterChips label="Filtrer par statut" items={FILTERS.map(([id, label]) => ({ href: url({ f: id }), label, count: counts[id], active: f === id }))} />
      </div>

      <div className={table.card}>
        <div className={table.toolbar}>
          <form role="search" className="relative min-w-60 flex-1">
            <label htmlFor="q" className="sr-only">Rechercher</label>
            <IconSearch size={17} className="pointer-events-none absolute top-1/2 start-3.5 -translate-y-1/2 text-ink-subtle" />
            <input id="q" name="q" defaultValue={q} placeholder="Nom, lien ou téléphone du propriétaire" type="search" className={cn(fieldClass, "ps-10")} />
            {f !== "all" && <input type="hidden" name="f" value={f} />}
          </form>
          <Link href="/admin/restaurants/nouveau" aria-label="Nouveau restaurant" title="Nouveau restaurant" className={iconButton}><IconPlus size={18} /></Link>
          <RefreshButton />
        </div>

        {shown.length === 0 ? (
          <div className="border-t border-line"><EmptyState icon="🔍" title="Aucun restaurant" description={q || f !== "all" ? "Aucun résultat pour ces critères." : "Créez votre premier restaurant."} /></div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className={table.table}>
                <thead className={table.thead}>
                  <tr>
                    <th className={table.th}>Restaurant</th>
                    <th className={table.th}>Propriétaire</th>
                    <th className={table.th}>Payé jusqu&apos;au</th>
                    <th className={cn(table.th, "text-end")}>Plats</th>
                    <th className={cn(table.th, "text-end")}>Vues 7 j</th>
                    <th className={table.th}>État</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={r.id} className={cn(table.tr, "relative")}>
                      <td className={table.td}>
                        <Link href={adminRestaurantPath(r)} className="font-semibold after:absolute after:inset-0">{r.name}</Link>
                        <p className="text-[13px] text-ink-muted">/{r.slug}</p>
                      </td>
                      <td className={cn(table.td, "text-ink-muted")} dir="ltr">{r.owner_phone ? formatCIPhone(r.owner_phone) : r.owner_email ?? "À compléter"}</td>
                      <td className={cn(table.td, "tabular-nums", r.paid_until && r.paid_until < today && "text-danger")}>{fmtDate(r.paid_until)}</td>
                      <td className={cn(table.td, "text-end tabular-nums")}>{r.dishes}</td>
                      <td className={cn(table.td, "text-end tabular-nums")}>{nf.format(r.views_7d)}</td>
                      <td className={table.td}>{state(r)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-line border-t border-line md:hidden">
              {shown.map((r) => (
                <li key={r.id}>
                  <Link href={adminRestaurantPath(r)} className="flex items-center justify-between gap-3 px-4 py-3.5 active:bg-surface-muted">
                    <div className="min-w-0"><p className="truncate font-semibold">{r.name}</p><p className="text-[13px] text-ink-muted">{r.dishes} plats · payé jusqu&apos;au {fmtDate(r.paid_until)}</p></div>
                    {state(r)}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
        <Pagination page={page} pages={pages} total={list.length} from={(page - 1) * PER_PAGE + 1} to={(page - 1) * PER_PAGE + shown.length} href={(p) => url({ page: p })} />
      </div>
    </>
  );
}
