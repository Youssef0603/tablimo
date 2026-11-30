import Link from "next/link";
import { auditLabel } from "../audit-labels";
import { AdminHeader } from "../ui";
import { requireAdminPage } from "@/server/services/admin";

export default async function AdminJournal() {
  const { supabase } = await requireAdminPage();
  const { data } = await supabase.from("audit_log").select("id, action, created_at, restaurant_id, actor_id, details, restaurant:restaurants(name)").neq("action", "support.page_view").order("created_at", { ascending: false }).limit(100);
  return (
    <>
      <AdminHeader title="Journal" subtitle="Les 100 dernières actions sur la plateforme." />
      <div className="divide-y divide-line rounded-xl border border-line bg-surface">
        {(data ?? []).map((l) => (
          <div key={l.id} className="flex flex-col px-4 py-3 text-sm">
            <span className="font-medium">{auditLabel(l.action)}</span>
            <span className="text-ink-muted">
              {new Date(l.created_at).toLocaleString("fr-CI")}
              {l.restaurant_id && <> · <Link className="underline" href={`/admin/restaurants/${l.restaurant_id}`}>{(l.restaurant as { name: string } | null)?.name ?? l.restaurant_id}</Link></>}
            </span>
          </div>
        ))}
        {(data ?? []).length === 0 && <p className="p-4 text-sm text-ink-muted">Aucune action.</p>}
      </div>
    </>
  );
}
