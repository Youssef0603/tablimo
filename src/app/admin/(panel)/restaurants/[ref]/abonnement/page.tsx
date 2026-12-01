import { getT } from "@/i18n/server";
import { formatFCFA } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Badge, Panel, table } from "../../../ui";
import { PaymentForm } from "../actions";
import { loadAdminRestaurant, shortDate } from "../data";


export default async function AdminBillingPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const { supabase, subs, paid, paidUntil, r } = await loadAdminRestaurant(ref);
  const id = r.id;
  const t = (await getT()).admin;
  const tb = t.billing;
  const date = (d: string) => shortDate(d, t.intl);
  const { data: plans } = await supabase.from("plans").select("id, name, price_fcfa_monthly, price_fcfa_yearly").eq("active", true).order("sort");
  const total = subs.reduce((s, x) => s + (x.amount_fcfa ?? 0), 0);
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-line bg-surface p-4"><p className="text-sm text-ink-muted">{tb.subscription}</p><p className="mt-1.5">{paid ? <Badge tone="green">{tb.paidUntil(paidUntil ? date(paidUntil) : "—")}</Badge> : <Badge tone="amber">{t.state.unpaid}</Badge>}</p></div>
          <div className="rounded-xl border border-line bg-surface p-4"><p className="text-sm text-ink-muted">{tb.total}</p><p className="mt-1 text-xl font-semibold tabular-nums">{formatFCFA(total)}</p></div>
        </div>
        <Panel title={tb.history}>
          {subs.length === 0 ? <p className="text-sm text-ink-muted">{tb.none}</p> : (
            <div className="-mx-5 -mb-5 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className={table.thead}><tr><th className={table.th}>{tb.cols.date}</th><th className={table.th}>{tb.cols.method}</th><th className={table.th}>{tb.cols.reference}</th><th className={table.th}>{tb.cols.until}</th><th className={cn(table.th, "text-end")}>{tb.cols.amount}</th></tr></thead>
                <tbody>
                  {subs.map((s) => (
                    <tr key={s.id} className={table.tr}>
                      <td className="px-5 py-3.5 whitespace-nowrap">{date(s.created_at)}</td>
                      <td className="px-5 py-3.5">{s.payment_method ? tb.methods[s.payment_method] ?? s.payment_method : "—"}</td>
                      <td className="px-5 py-3.5 text-ink-muted">{s.payment_reference ?? "—"}</td>
                      <td className="px-5 py-3.5 whitespace-nowrap">{s.paid_until ? date(s.paid_until) : "—"}</td>
                      <td className="px-5 py-3.5 text-end font-medium whitespace-nowrap tabular-nums">{s.amount_fcfa != null ? formatFCFA(s.amount_fcfa) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
      <Panel title={tb.record} description={tb.recordHint}>
        <PaymentForm rid={id} plans={plans ?? []} />
      </Panel>
    </div>
  );
}
