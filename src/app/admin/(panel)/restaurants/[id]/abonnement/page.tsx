import { formatFCFA } from "@/lib/format";
import { Badge, Panel } from "../../../ui";
import { PaymentForm } from "../actions";
import { loadAdminRestaurant, shortDate } from "../data";

const METHOD: Record<string, string> = { wave: "Wave", orange_money: "Orange Money", mtn_momo: "MTN MoMo", moov_money: "Moov Money", cash: "Espèces", bank: "Virement", other: "Autre" };

export default async function AdminBillingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, subs, paid, paidUntil } = await loadAdminRestaurant(id);
  const { data: plans } = await supabase.from("plans").select("id, name, price_fcfa_monthly").eq("active", true).order("sort");
  const total = subs.reduce((s, x) => s + (x.amount_fcfa ?? 0), 0);
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-line bg-surface p-4"><p className="text-sm text-ink-muted">Abonnement</p><p className="mt-1.5">{paid ? <Badge tone="green">Payé jusqu&apos;au {paidUntil ? shortDate(paidUntil) : "—"}</Badge> : <Badge tone="amber">Impayé</Badge>}</p></div>
          <div className="rounded-xl border border-line bg-surface p-4"><p className="text-sm text-ink-muted">Total encaissé</p><p className="mt-1 text-xl font-semibold tabular-nums">{formatFCFA(total)}</p></div>
        </div>
        <Panel title="Historique des paiements">
          {subs.length === 0 ? <p className="text-sm text-ink-muted">Aucun paiement pour l&apos;instant.</p> : (
            <div className="-mx-5 -mb-5 overflow-x-auto border-t border-line">
              <table className="w-full text-sm">
                <thead className="bg-surface-muted/60"><tr className="text-xs font-medium text-ink-muted"><th className="px-5 py-2.5 text-start">Date</th><th className="px-5 py-2.5 text-start">Moyen</th><th className="px-5 py-2.5 text-start">Référence</th><th className="px-5 py-2.5 text-start">Jusqu&apos;au</th><th className="px-5 py-2.5 text-end">Montant</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {subs.map((s) => (
                    <tr key={s.id}>
                      <td className="px-5 py-3 whitespace-nowrap">{shortDate(s.created_at)}</td>
                      <td className="px-5 py-3">{s.payment_method ? METHOD[s.payment_method] : "—"}</td>
                      <td className="px-5 py-3 text-ink-muted">{s.payment_reference ?? "—"}</td>
                      <td className="px-5 py-3 whitespace-nowrap">{s.paid_until ? shortDate(s.paid_until) : "—"}</td>
                      <td className="px-5 py-3 text-end font-medium whitespace-nowrap tabular-nums">{s.amount_fcfa != null ? formatFCFA(s.amount_fcfa) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
      <Panel title="Enregistrer un paiement" description="Après réception par Wave, Orange Money ou en espèces. La date de fin se prolonge automatiquement.">
        <PaymentForm rid={id} plans={plans ?? []} />
      </Panel>
    </div>
  );
}
