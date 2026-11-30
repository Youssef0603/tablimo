import Link from "next/link";
import { cn } from "@/lib/cn";
import { requireAdminPage } from "@/server/services/admin";
import { auditLabel } from "../audit-labels";
import { adminRestaurantPath } from "../paths";
import { AdminHeader, table } from "../ui";

export default async function AdminJournal() {
  const { supabase } = await requireAdminPage();
  const { data } = await supabase.from("audit_log").select("id, action, created_at, restaurant_id, restaurant:restaurants(name, slug)")
    .neq("action", "support.page_view").order("created_at", { ascending: false }).limit(100);
  const rows = data ?? [];
  return (
    <>
      <AdminHeader eyebrow="Plateforme" title="Journal" subtitle="Les 100 dernières actions effectuées sur la plateforme." kpi={{ value: rows.length, label: "Actions" }} />
      <div className={table.card}>
        {rows.length === 0 ? <p className="p-6 text-sm text-ink-muted">Aucune action.</p> : (
          <div className="overflow-x-auto">
            <table className={table.table}>
              <thead className={cn(table.thead, "border-t-0")}><tr><th className={table.th}>Date</th><th className={table.th}>Action</th><th className={table.th}>Restaurant</th></tr></thead>
              <tbody>
                {rows.map((l) => (
                  <tr key={l.id} className={table.tr}>
                    <td className={cn(table.td, "whitespace-nowrap text-ink-muted tabular-nums")}>{new Date(l.created_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</td>
                    <td className={cn(table.td, "font-medium")}>{auditLabel(l.action)}</td>
                    <td className={table.td}>{l.restaurant_id ? <Link className="hover:underline" href={adminRestaurantPath({ id: l.restaurant_id, slug: (l.restaurant as { slug: string } | null)?.slug ?? l.restaurant_id })}>{(l.restaurant as { name: string } | null)?.name ?? "—"}</Link> : <span className="text-ink-muted">Plateforme</span>}</td>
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
