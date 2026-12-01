"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Input, Toggle } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { useT } from "@/i18n/client";
import { formatFCFA } from "@/lib/format";
import { freeMonths } from "@/lib/plans";
import { slugify } from "@/lib/slug";
import { savePlan } from "@/server/actions/admin";
import { FormSection as Section } from "../ui";

type Plan = { id: string; name: string; price_fcfa_monthly: number; price_fcfa_yearly: number | null; active: boolean; sort: number; limits: Record<string, number>; features: Record<string, boolean> };

const num = (s: string) => Number(s.replace(/\D/g, "") || 0);

export function PlanEditor({ plan, isNew, isDefault }: { plan: Plan; isNew?: boolean; isDefault?: boolean }) {
  const router = useRouter();
  const t = useT().admin;
  const tp = t.plans;
  const [p, setP] = useState(plan);
  const [saved, setSaved] = useState(plan);
  const { run, pending } = useAction();
  const dirty = JSON.stringify(p) !== JSON.stringify(saved);

  async function save() {
    // A new plan gets its technical id from its name ("Premium" -> "premium").
    const data = isNew ? { ...p, id: slugify(p.name).slice(0, 32) || "formule" } : p;
    const res = await run(() => savePlan(data, { create: isNew }), { success: isNew ? tp.created : tp.saved });
    if (!res.ok) return;
    if (isNew) router.push("/admin/formules");
    else setSaved(p);
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="divide-y divide-line">
        <Section title={tp.price.title} hint={tp.price.hint}>
          <div className="grid gap-4 sm:grid-cols-3">
            <Input label={tp.price.name} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} maxLength={40} />
            <Input label={tp.price.perMonth} inputMode="numeric" suffix="FCFA" value={p.price_fcfa_monthly ? String(p.price_fcfa_monthly) : ""}
              onChange={(e) => setP({ ...p, price_fcfa_monthly: num(e.target.value) })} hint={p.price_fcfa_monthly ? tp.price.monthly(formatFCFA(p.price_fcfa_monthly)) : tp.price.required} />
            <Input label={tp.price.perYear} inputMode="numeric" suffix="FCFA" value={p.price_fcfa_yearly ? String(p.price_fcfa_yearly) : ""}
              onChange={(e) => setP({ ...p, price_fcfa_yearly: num(e.target.value) || null })}
              hint={p.price_fcfa_yearly && p.price_fcfa_monthly ? tp.price.saving(freeMonths({ price: p.price_fcfa_monthly, yearly: p.price_fcfa_yearly })) : tp.price.yearlyHint} />
          </div>
        </Section>

        <Section title={tp.limits.title} hint={tp.limits.hint}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(tp.limits.items).map(([key, [label, unit]]) => (
              <Input key={key} label={label} inputMode="numeric" suffix={unit} value={p.limits[key] != null ? String(p.limits[key]) : ""}
                onChange={(e) => setP({ ...p, limits: { ...p.limits, [key]: num(e.target.value) } })} />
            ))}
          </div>
        </Section>

        <Section title={tp.availability.title} hint={isDefault ? tp.availability.hintDefault : tp.availability.hint}>
          <Toggle label={tp.availability.toggle} description={tp.availability.toggleHint} checked={p.active} disabled={isDefault}
            onChange={(v) => setP({ ...p, active: v })} />
        </Section>

        <Section title={tp.features.title} hint={tp.features.hint}>
          <div className="-my-2 divide-y divide-line">
            {Object.entries(tp.features.items).map(([key, [label, hint]]) => (
              <Toggle key={key} label={label} description={hint} checked={Boolean(p.features[key])}
                onChange={(v) => setP({ ...p, features: { ...p.features, [key]: v } })} />
            ))}
          </div>
        </Section>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line bg-surface-muted/50 px-5 py-3 md:px-6">
        {dirty && <span className="me-auto text-sm text-ink-muted">{t.unsaved}</span>}
        {isNew
          ? <Button variant="secondary" size="sm" onClick={() => router.push("/admin/formules")}>{t.cancel}</Button>
          : <Button variant="secondary" size="sm" disabled={!dirty || pending} onClick={() => setP(saved)}>{t.cancel}</Button>}
        <Button size="sm" loading={pending} disabled={(!isNew && !dirty) || !p.name.trim() || p.price_fcfa_monthly <= 0} onClick={save}>{isNew ? tp.create : t.save}</Button>
      </div>
    </div>
  );
}
