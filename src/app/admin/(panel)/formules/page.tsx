import Link from "next/link";
import { ButtonLink, EmptyState } from "@/components/ui";
import { IconPlus } from "@/components/icons";
import { cn } from "@/lib/cn";
import { formatFCFA } from "@/lib/format";
import { getT } from "@/i18n/server";
import { requireAdminPage } from "@/server/services/admin";
import { AdminHeader, Badge, table } from "../ui";

export default async function AdminPlans() {
  const { supabase } = await requireAdminPage();
  const t = (await getT()).admin;
  const [{ data: plans }, { data: restaurants }] = await Promise.all([
    supabase.from("plans").select("id, name, price_fcfa_monthly, price_fcfa_yearly, active, is_default, limits").order("sort").order("price_fcfa_monthly"),
    supabase.from("restaurants").select("plan_id"),
  ]);
  const count = (id: string) => (restaurants ?? []).filter((r) => r.plan_id === id).length;
  const list = plans ?? [];
  return (
    <>
      <AdminHeader eyebrow={t.nav.platform} title={t.nav.plans} subtitle={t.plans.subtitle}
        actions={<ButtonLink href="/admin/formules/nouvelle" icon={<IconPlus size={18} />}>{t.plans.new}</ButtonLink>} />
      <div className={table.card}>
        {list.length === 0 ? <EmptyState icon="💳" title={t.plans.empty} /> : (
          <div className="overflow-x-auto">
            <table className={table.table}>
              <thead className={cn(table.thead, "border-t-0")}>
                <tr><th className={table.th}>{t.plans.cols.plan}</th><th className={cn(table.th, "text-end")}>{t.plans.cols.price}</th><th className={cn(table.th, "text-end")}>{t.plans.cols.yearly}</th><th className={cn(table.th, "text-end")}>{t.plans.cols.maxDishes}</th><th className={cn(table.th, "text-end")}>{t.plans.cols.restaurants}</th><th className={table.th}>{t.plans.cols.state}</th></tr>
              </thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.id} className={cn(table.tr, "relative")}>
                    <td className={table.td}><Link href={`/admin/formules/${p.id}`} className="font-semibold after:absolute after:inset-0">{p.name}</Link>{p.is_default && <span className="ms-2 text-[13px] text-ink-muted">{t.plans.isDefault}</span>}</td>
                    <td className={cn(table.td, "text-end font-medium tabular-nums")}>{formatFCFA(p.price_fcfa_monthly)}</td><td className={cn(table.td, "text-end tabular-nums")}>{p.price_fcfa_yearly ? formatFCFA(p.price_fcfa_yearly) : "—"}</td>
                    <td className={cn(table.td, "text-end tabular-nums")}>{(p.limits as Record<string, number>).max_dishes ?? "—"}</td>
                    <td className={cn(table.td, "text-end tabular-nums")}>{count(p.id)}</td>
                    <td className={table.td}>{p.active ? <Badge tone="green">{t.plans.offered}</Badge> : <Badge tone="grey">{t.plans.disabled}</Badge>}</td>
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
