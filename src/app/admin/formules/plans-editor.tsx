"use client";
import { useState } from "react";
import { Button, Card, Input, Toggle } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { savePlan } from "@/server/actions/admin";

const LIMITS: [string, string][] = [["max_dishes", "Plats max"], ["max_photos", "Photos max"], ["stats_history_days", "Historique stats (jours)"], ["max_branches", "Établissements"], ["max_table_codes", "QR de table"], ["max_members", "Membres d'équipe"]];
const FEATURES: [string, string][] = [["remove_branding", "Sans mention Tablimo"], ["translations", "Traductions EN"], ["table_qr", "QR par table"], ["menu_import_help", "Saisie du menu papier"]];
type Plan = { id: string; name: string; price_fcfa_monthly: number; active: boolean; sort: number; limits: Record<string, number>; features: Record<string, boolean> };

export function PlansEditor({ plans }: { plans: Plan[] }) {
  return (
    <div className="flex flex-col gap-4">
      {plans.map((p) => <PlanCard key={p.id} plan={p} />)}
      <PlanCard plan={{ id: "", name: "", price_fcfa_monthly: 0, active: true, sort: plans.length, limits: {}, features: {} }} isNew />
    </div>
  );
}

function PlanCard({ plan, isNew }: { plan: Plan; isNew?: boolean }) {
  const [p, setP] = useState(plan);
  const { run, pending } = useAction();
  return (
    <Card className="flex flex-col gap-3 p-4">
      <h2 className="font-bold">{isNew ? "Nouvelle formule" : p.name}</h2>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Identifiant" value={p.id} disabled={!isNew} onChange={(e) => setP({ ...p, id: e.target.value })} />
        <Input label="Nom affiché" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />
        <Input label="Prix mensuel" inputMode="numeric" suffix="FCFA" value={String(p.price_fcfa_monthly)} onChange={(e) => setP({ ...p, price_fcfa_monthly: Number(e.target.value.replace(/\D/g, "") || 0) })} />
        <Input label="Ordre" inputMode="numeric" value={String(p.sort)} onChange={(e) => setP({ ...p, sort: Number(e.target.value.replace(/\D/g, "") || 0) })} />
        {LIMITS.map(([k, l]) => (
          <Input key={k} label={l} inputMode="numeric" value={p.limits[k] != null ? String(p.limits[k]) : ""} onChange={(e) => setP({ ...p, limits: { ...p.limits, [k]: Number(e.target.value.replace(/\D/g, "") || 0) } })} />
        ))}
      </div>
      <div className="divide-y divide-line">
        {FEATURES.map(([k, l]) => <Toggle key={k} label={l} checked={Boolean(p.features[k])} onChange={(v) => setP({ ...p, features: { ...p.features, [k]: v } })} />)}
        <Toggle label="Formule active (proposée)" checked={p.active} onChange={(v) => setP({ ...p, active: v })} />
      </div>
      <Button loading={pending} disabled={!p.id || !p.name} onClick={() => run(() => savePlan(p), { success: "Formule enregistrée" })}>Enregistrer</Button>
    </Card>
  );
}
