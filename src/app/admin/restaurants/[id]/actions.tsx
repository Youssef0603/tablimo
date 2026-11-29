"use client";
import { useState, type FormEvent } from "react";
import { Button, Card, Input, Toggle, fieldClass } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { recordPayment, resetUserPassword, setRestaurantPlan, setRestaurantStatus, transferOwnership } from "@/server/actions/admin";

const METHODS = [["wave", "Wave"], ["orange_money", "Orange Money"], ["mtn_momo", "MTN MoMo"], ["moov_money", "Moov Money"], ["cash", "Espèces"], ["bank", "Virement"], ["other", "Autre"]] as const;

export function AdminRestaurantActions({ rid, status, planId, plans }: { rid: string; status: string; planId: string; plans: { id: string; name: string; price_fcfa_monthly: number }[] }) {
  const { run, pending } = useAction();
  const paid = plans.filter((p) => p.price_fcfa_monthly > 0);
  const [pay, setPay] = useState({ plan_id: paid[0]?.id ?? "", months: "1", method: "wave", reference: "", amount: String(paid[0]?.price_fcfa_monthly ?? "") });
  const [owner, setOwner] = useState({ email: "", phone: "", demote: true });
  const [newPassword, setNewPassword] = useState<string | null>(null);

  async function submitPayment(e: FormEvent) {
    e.preventDefault();
    await run(() => recordPayment(rid, { plan_id: pay.plan_id, months: Number(pay.months), payment_method: pay.method, payment_reference: pay.reference, amount_fcfa: Number(pay.amount.replace(/\D/g, "") || 0) }), { success: "Paiement enregistré" });
  }
  async function submitOwner(e: FormEvent) {
    e.preventDefault();
    const res = await run(() => transferOwnership(rid, { email: owner.email || null, phone: owner.phone || null, demoteOthers: owner.demote }), { success: "Propriété transférée" });
    if (res.ok) { setOwner({ email: "", phone: "", demote: true }); setNewPassword(res.data.password ?? null); }
  }

  return (
    <>
      <Card className="flex flex-col gap-3 p-4">
        <h2 className="font-bold">Enregistrer un paiement</h2>
        <form onSubmit={submitPayment} className="grid grid-cols-2 gap-3">
          <div className="col-span-2 flex flex-col gap-1.5">
            <label htmlFor="pay-plan" className="text-sm font-semibold">Formule</label>
            <select id="pay-plan" className={fieldClass} value={pay.plan_id} onChange={(e) => { const p = plans.find((x) => x.id === e.target.value); setPay({ ...pay, plan_id: e.target.value, amount: String((p?.price_fcfa_monthly ?? 0) * Number(pay.months)) }); }}>
              {paid.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <Input label="Mois" inputMode="numeric" value={pay.months} onChange={(e) => { const m = e.target.value.replace(/\D/g, ""); const p = plans.find((x) => x.id === pay.plan_id); setPay({ ...pay, months: m, amount: String((p?.price_fcfa_monthly ?? 0) * Number(m || 0)) }); }} />
          <Input label="Montant" inputMode="numeric" suffix="FCFA" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="pay-method" className="text-sm font-semibold">Moyen</label>
            <select id="pay-method" className={fieldClass} value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>
              {METHODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <Input label="Référence" value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} />
          <Button type="submit" className="col-span-2" loading={pending}>Enregistrer le paiement</Button>
        </form>
      </Card>

      <Card className="flex flex-col gap-3 p-4">
        <h2 className="font-bold">Formule et statut</h2>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="plan" className="text-sm font-semibold">Changer la formule (sans paiement)</label>
          <select id="plan" className={fieldClass} defaultValue={planId} onChange={(e) => run(() => setRestaurantPlan(rid, e.target.value), { success: "Formule changée" })}>
            {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <Toggle label="Restaurant actif" description={status === "suspended" ? "Suspendu : le menu public est hors ligne" : "Le menu public est accessible"}
          checked={status !== "suspended"} disabled={pending}
          onChange={(v) => run(() => setRestaurantStatus(rid, v ? "active" : "suspended"), { success: v ? "Réactivé" : "Suspendu" })} />
      </Card>

      <Card className="flex flex-col gap-3 p-4">
        <h2 className="font-bold">Transférer la propriété</h2>
        <form onSubmit={submitOwner} className="flex flex-col gap-3">
          <Input label="E-mail du nouveau propriétaire" type="email" value={owner.email} onChange={(e) => setOwner({ ...owner, email: e.target.value })} />
          <Input label="ou téléphone" type="tel" value={owner.phone} onChange={(e) => setOwner({ ...owner, phone: e.target.value })} placeholder="07 07 12 34 56" />
          <Toggle label="Les propriétaires actuels deviennent gérants" checked={owner.demote} onChange={(v) => setOwner({ ...owner, demote: v })} />
          <Button type="submit" variant="secondary" loading={pending} disabled={!owner.email && !owner.phone}>Transférer</Button>
        </form>
        {newPassword && <p className="rounded-md bg-success-soft p-3 text-[15px]">Nouveau compte créé. Mot de passe temporaire : <strong className="font-mono">{newPassword}</strong></p>}
      </Card>
    </>
  );
}

export function ResetPasswordButton({ rid, userId }: { rid: string; userId: string }) {
  const { run, pending } = useAction();
  const [pw, setPw] = useState<string | null>(null);
  if (pw) return <span className="rounded-md bg-success-soft px-2 py-1 font-mono text-sm font-bold">{pw}</span>;
  return (
    <button type="button" disabled={pending} onClick={async () => { const r = await run(() => resetUserPassword(rid, userId), { refresh: false }); if (r.ok) setPw(r.data.password); }}
      className="min-h-9 rounded-full bg-surface-muted px-3 text-xs font-semibold">Nouveau mot de passe</button>
  );
}
