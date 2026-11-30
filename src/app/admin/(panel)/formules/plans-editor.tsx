"use client";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button, Input, Toggle } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { formatFCFA } from "@/lib/format";
import { slugify } from "@/lib/slug";
import { savePlan } from "@/server/actions/admin";

type Plan = { id: string; name: string; price_fcfa_monthly: number; active: boolean; sort: number; limits: Record<string, number>; features: Record<string, boolean> };

const LIMITS: { key: string; label: string; unit: string }[] = [
  { key: "max_dishes", label: "Plats", unit: "plats" },
  { key: "max_photos", label: "Photos", unit: "photos" },
  { key: "max_table_codes", label: "QR codes de table", unit: "tables" },
  { key: "max_branches", label: "Établissements", unit: "adresses" },
  { key: "stats_history_days", label: "Historique des statistiques", unit: "jours" },
];
const FEATURES: { key: string; label: string; hint: string }[] = [
  { key: "translations", label: "Menu en plusieurs langues", hint: "Anglais et arabe en plus du français." },
  { key: "table_qr", label: "QR code par table", hint: "Statistiques et commandes WhatsApp par table." },
  { key: "menu_import_help", label: "Saisie du menu papier", hint: "Le restaurant envoie une photo, vous saisissez le menu." },
  { key: "remove_branding", label: "Sans mention « Menu créé avec Tablimo »", hint: "Masque le lien Tablimo en bas du menu." },
];
const num = (s: string) => Number(s.replace(/\D/g, "") || 0);

/** One section of the settings page: title and help on the left, controls on the right. */
function Section({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 px-5 py-6 md:grid-cols-[220px_minmax(0,1fr)] md:gap-10 md:px-6">
      <div><h2 className="text-sm font-semibold">{title}</h2><p className="mt-1 text-sm text-ink-muted">{hint}</p></div>
      <div>{children}</div>
    </section>
  );
}

export function PlanEditor({ plan, isNew, isDefault }: { plan: Plan; isNew?: boolean; isDefault?: boolean }) {
  const router = useRouter();
  const [p, setP] = useState(plan);
  const [saved, setSaved] = useState(plan);
  const { run, pending } = useAction();
  const dirty = JSON.stringify(p) !== JSON.stringify(saved);

  async function save() {
    // A new plan gets its technical id from its name ("Premium" -> "premium").
    const data = isNew ? { ...p, id: slugify(p.name).slice(0, 32) || "formule" } : p;
    const res = await run(() => savePlan(data, { create: isNew }), { success: isNew ? "Formule créée" : "Formule enregistrée" });
    if (!res.ok) return;
    if (isNew) router.push("/admin/formules");
    else setSaved(p);
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="divide-y divide-line">
        <Section title="Tarif" hint="Ce que paie un restaurant chaque mois. Affiché sur le site et dans l'espace des restaurants.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Nom de la formule" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} maxLength={40} />
            <Input label="Prix par mois" inputMode="numeric" suffix="FCFA" value={p.price_fcfa_monthly ? String(p.price_fcfa_monthly) : ""}
              onChange={(e) => setP({ ...p, price_fcfa_monthly: num(e.target.value) })} hint={p.price_fcfa_monthly ? `${formatFCFA(p.price_fcfa_monthly)} / mois` : "Obligatoire : pas de formule gratuite."} />
          </div>
        </Section>

        <Section title="Limites" hint="Le maximum autorisé par restaurant.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {LIMITS.map((l) => (
              <Input key={l.key} label={l.label} inputMode="numeric" suffix={l.unit} value={p.limits[l.key] != null ? String(p.limits[l.key]) : ""}
                onChange={(e) => setP({ ...p, limits: { ...p.limits, [l.key]: num(e.target.value) } })} />
            ))}
          </div>
        </Section>

        <Section title="Disponibilité" hint={isDefault ? "Formule par défaut des nouveaux restaurants." : "Une formule désactivée n'est plus proposée, mais les restaurants qui l'ont la gardent."}>
          <Toggle label="Proposée aux restaurants" description="Affichée sur le site et au moment d'enregistrer un paiement." checked={p.active} disabled={isDefault}
            onChange={(v) => setP({ ...p, active: v })} />
        </Section>

        <Section title="Inclus" hint="Les fonctionnalités dont profitent les restaurants.">
          <div className="-my-2 divide-y divide-line">
            {FEATURES.map((f) => (
              <Toggle key={f.key} label={f.label} description={f.hint} checked={Boolean(p.features[f.key])}
                onChange={(v) => setP({ ...p, features: { ...p.features, [f.key]: v } })} />
            ))}
          </div>
        </Section>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line bg-surface-muted/50 px-5 py-3 md:px-6">
        {dirty && <span className="me-auto text-sm text-ink-muted">Modifications non enregistrées</span>}
        {isNew
          ? <Button variant="secondary" size="sm" onClick={() => router.push("/admin/formules")}>Annuler</Button>
          : <Button variant="secondary" size="sm" disabled={!dirty || pending} onClick={() => setP(saved)}>Annuler</Button>}
        <Button size="sm" loading={pending} disabled={(!isNew && !dirty) || !p.name.trim() || p.price_fcfa_monthly <= 0} onClick={save}>{isNew ? "Créer la formule" : "Enregistrer"}</Button>
      </div>
    </div>
  );
}
