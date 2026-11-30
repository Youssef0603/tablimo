"use client";
import { useState, type FormEvent } from "react";
import { Button, Input, Toggle, fieldClass } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { recordPayment, setRestaurantPlan, setRestaurantStatus, transferOwnership } from "@/server/actions/admin";

type Plan = { id: string; name: string; price_fcfa_monthly: number };
const METHODS = [["wave", "Wave"], ["orange_money", "Orange Money"], ["mtn_momo", "MTN MoMo"], ["moov_money", "Moov Money"], ["cash", "Espèces"], ["bank", "Virement"], ["other", "Autre"]] as const;

export function PaymentForm({ rid, plans }: { rid: string; plans: Plan[] }) {
  const { run, pending } = useAction();
  const first = plans.find((p) => p.price_fcfa_monthly > 0);
  const [pay, setPay] = useState({ plan_id: first?.id ?? "", months: "1", method: "wave", reference: "", amount: String(first?.price_fcfa_monthly ?? "") });
  const priceOf = (id: string) => plans.find((x) => x.id === id)?.price_fcfa_monthly ?? 0;
  async function submit(e: FormEvent) {
    e.preventDefault();
    const res = await run(() => recordPayment(rid, { plan_id: pay.plan_id, months: Number(pay.months), payment_method: pay.method, payment_reference: pay.reference, amount_fcfa: Number(pay.amount.replace(/\D/g, "") || 0) }), { success: "Paiement enregistré" });
    if (res.ok) setPay((p) => ({ ...p, reference: "" }));
  }
  return (
    <form onSubmit={submit} className="grid grid-cols-2 gap-4">
      {plans.length > 1 && (
        <div className="col-span-2 flex flex-col gap-1.5">
          <label htmlFor="pay-plan" className="text-sm font-semibold">Formule</label>
          <select id="pay-plan" className={fieldClass} value={pay.plan_id} onChange={(e) => setPay({ ...pay, plan_id: e.target.value, amount: String(priceOf(e.target.value) * Number(pay.months)) })}>
            {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="pay-months" className="text-sm font-semibold">Durée</label>
        <select id="pay-months" className={fieldClass} value={pay.months} onChange={(e) => setPay({ ...pay, months: e.target.value, amount: String(priceOf(pay.plan_id) * Number(e.target.value)) })}>
          {[1, 2, 3, 6, 12].map((m) => <option key={m} value={m}>{m} mois</option>)}
        </select>
      </div>
      <Input label="Montant" inputMode="numeric" suffix="FCFA" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="pay-method" className="text-sm font-semibold">Moyen</label>
        <select id="pay-method" className={fieldClass} value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>
          {METHODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <Input label="Référence" value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} placeholder="Facultatif" />
      <Button type="submit" className="col-span-2" loading={pending} disabled={!pay.plan_id}>Enregistrer le paiement</Button>
    </form>
  );
}

export function PlanAndStatus({ rid, status, planId, plans }: { rid: string; status: string; planId: string; plans: Plan[] }) {
  const { run, pending } = useAction();
  return (
    <div className="flex flex-col gap-4">
      <Toggle label="Restaurant actif" description={status === "suspended" ? "Suspendu : le menu public est hors ligne." : "Le menu peut être en ligne."}
        checked={status !== "suspended"} disabled={pending}
        onChange={(v) => run(() => setRestaurantStatus(rid, v ? "active" : "suspended"), { success: v ? "Réactivé" : "Suspendu" })} />
      {plans.length > 1 && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="plan" className="text-sm font-semibold">Formule (sans paiement)</label>
          <select id="plan" className={fieldClass} defaultValue={planId} onChange={(e) => run(() => setRestaurantPlan(rid, e.target.value), { success: "Formule changée" })}>
            {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      )}
    </div>
  );
}

export function TransferOwner({ rid }: { rid: string }) {
  const { run, pending } = useAction();
  const [owner, setOwner] = useState({ email: "", phone: "" });
  const [password, setPassword] = useState<string | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const res = await run(() => transferOwnership(rid, { email: owner.email || null, phone: owner.phone || null }), { success: "Propriétaire changé" });
    if (res.ok) { setOwner({ email: "", phone: "" }); setPassword(res.data.password ?? null); }
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Input label="Téléphone" type="tel" value={owner.phone} onChange={(e) => setOwner({ ...owner, phone: e.target.value })} placeholder="07 07 12 34 56" />
      <Input label="ou e-mail" type="email" value={owner.email} onChange={(e) => setOwner({ ...owner, email: e.target.value })} />
      <Button type="submit" size="sm" className="self-start" loading={pending} disabled={!owner.email && !owner.phone}>Changer de propriétaire</Button>
      {password && <p className="rounded-lg bg-success-soft p-3 text-sm">Nouveau compte. Mot de passe temporaire : <strong className="font-mono">{password}</strong>. Envoyez l&apos;accès depuis l&apos;onglet Aperçu.</p>}
    </form>
  );
}
