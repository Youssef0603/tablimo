import Link from "next/link";
import { cn } from "@/lib/cn";
import { getT } from "@/i18n/server";
import { requireAdminPage } from "@/server/services/admin";
import { auditLabel } from "../audit-labels";
import { adminRestaurantPath } from "../paths";
import { AdminHeader, table } from "../ui";

export default async function AdminJournal() {
  const { supabase } = await requireAdminPage();
  const t = (await getT()).admin;
  const { data } = await supabase.from("audit_log").select("id, action, created_at, restaurant_id, restaurant:restaurants(name, slug)")
    .neq("action", "support.page_view").order("created_at", { ascending: false }).limit(100);
  const rows = data ?? [];
  return (
    <>
      <AdminHeader eyebrow={t.nav.platform} title={t.nav.journal} subtitle={t.journal.subtitle} kpi={{ value: rows.length, label: t.journal.kpi }} />
      <div className={table.card}>
        {rows.length === 0 ? <p className="p-6 text-sm text-ink-muted">{t.journal.empty}</p> : (
          <div className="overflow-x-auto">
            <table className={table.table}>
              <thead className={cn(table.thead, "border-t-0")}><tr><th className={table.th}>{t.journal.cols.date}</th><th className={table.th}>{t.journal.cols.action}</th><th className={table.th}>{t.journal.cols.restaurant}</th></tr></thead>
              <tbody>
                {rows.map((l) => (
                  <tr key={l.id} className={table.tr}>
                    <td className={cn(table.td, "whitespace-nowrap text-ink-muted tabular-nums")}>{new Date(l.created_at).toLocaleString(t.intl, { dateStyle: "short", timeStyle: "short" })}</td>
                    <td className={cn(table.td, "font-medium")}>{auditLabel(t, l.action)}</td>
                    <td className={table.td}>{l.restaurant_id ? <Link className="hover:underline" href={adminRestaurantPath({ id: l.restaurant_id, slug: (l.restaurant as { slug: string } | null)?.slug ?? l.restaurant_id })}>{(l.restaurant as { name: string } | null)?.name ?? "—"}</Link> : <span className="text-ink-muted">{t.journal.platform}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
