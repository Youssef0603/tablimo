import Link from "next/link";
import { Card } from "@/components/ui";
import { requireAdminPage } from "@/server/services/admin";

export default async function AdminJournal() {
  const { supabase } = await requireAdminPage();
  const { data } = await supabase.from("audit_log").select("id, action, created_at, restaurant_id, actor_id, details, restaurant:restaurants(name)").order("created_at", { ascending: false }).limit(100);
  return (
    <>
      <h1 className="mb-4 text-2xl font-extrabold">Journal d&apos;audit</h1>
      <Card className="divide-y divide-line">
        {(data ?? []).map((l) => (
          <div key={l.id} className="flex flex-col px-4 py-3 text-sm">
            <span className="font-semibold">{l.action}</span>
            <span className="text-ink-muted">
              {new Date(l.created_at).toLocaleString("fr-CI")}
              {l.restaurant_id && <> · <Link className="underline" href={`/admin/restaurants/${l.restaurant_id}`}>{(l.restaurant as { name: string } | null)?.name ?? l.restaurant_id}</Link></>}
            </span>
          </div>
        ))}
        {(data ?? []).length === 0 && <p className="p-4 text-sm text-ink-muted">Aucune action.</p>}
      </Card>
    </>
  );
}
