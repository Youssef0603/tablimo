"use client";
import { useState } from "react";
import {
  Button, Card, EmptyState, Input, Sheet, Skeleton, Tabs, Textarea, Toggle, ToastProvider, useToast,
} from "@/components/ui";
import { formatFCFA } from "@/lib/format";

const swatches = [
  ["canvas", "bg-canvas"], ["surface", "bg-surface"], ["surface-muted", "bg-surface-muted"], ["line", "bg-line"],
  ["ink", "bg-ink"], ["ink-muted", "bg-ink-muted"], ["accent", "bg-accent"], ["accent-soft", "bg-accent-soft"],
  ["success", "bg-success"], ["warning", "bg-warning"], ["danger", "bg-danger"],
] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-bold uppercase tracking-wider text-ink-muted">{title}</h2>
      {children}
    </section>
  );
}

function Inner() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(true);
  const [tab, setTab] = useState("plats");
  return (
    <main className="mx-auto flex max-w-md flex-col gap-8 px-4 py-8">
      <h1 className="text-2xl font-extrabold">Design system</h1>

      <Section title="Couleurs">
        <div className="grid grid-cols-4 gap-2">
          {swatches.map(([name, cls]) => (
            <div key={name} className="flex flex-col gap-1">
              <div className={`h-12 rounded-sm border border-line ${cls}`} />
              <span className="text-xs text-ink-muted">{name}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Typographie">
        <p className="text-3xl font-extrabold">Titre 3xl</p>
        <p className="text-2xl font-bold">Titre 2xl</p>
        <p className="text-xl font-bold">Titre xl</p>
        <p className="text-lg">Texte lg — Attiéké poisson braisé</p>
        <p className="text-base">Texte base — Poisson thon braisé, attiéké, oignons, piment frais.</p>
        <p className="text-sm text-ink-muted">Texte sm muted</p>
        <p className="text-xl font-bold text-accent-text">{formatFCFA(6000)}</p>
      </Section>

      <Section title="Boutons">
        <Button block onClick={() => toast("Prix mis à jour", "success")}>Enregistrer</Button>
        <Button variant="secondary" block>Annuler</Button>
        <div className="flex gap-2">
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Supprimer</Button>
          <Button loading>Envoi</Button>
        </div>
      </Section>

      <Section title="Champs">
        <Input label="Nom du plat" placeholder="Garba" />
        <Input label="Prix" inputMode="numeric" suffix="FCFA" defaultValue="1500" hint="Prix TTC affiché au client" />
        <Input label="Numéro WhatsApp" defaultValue="07 00" error="Numéro invalide (10 chiffres)" />
        <Textarea label="Description" placeholder="Ingrédients, accompagnement…" />
      </Section>

      <Section title="Toggle & Tabs">
        <Card className="px-4">
          <Toggle checked={on} onChange={setOn} label="Disponible" description={on ? "Visible sur le menu" : "Affiché « Épuisé »"} />
        </Card>
        <Tabs label="Sections" value={tab} onChange={setTab} items={[{ id: "plats", label: "Plats" }, { id: "boissons", label: "Boissons" }, { id: "desserts", label: "Desserts" }]} />
      </Section>

      <Section title="Carte">
        <Card className="p-4">
          <p className="font-bold">Alloco poulet</p>
          <p className="text-sm text-ink-muted">Bananes plantain frites, poulet braisé</p>
          <p className="mt-2 font-bold">{formatFCFA(3500)}</p>
        </Card>
      </Section>

      <Section title="Skeleton">
        <div className="flex gap-3">
          <Skeleton className="size-20 shrink-0" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        </div>
      </Section>

      <Section title="Empty state">
        <Card><EmptyState icon="🍽️" title="Aucun plat pour l'instant" description="Ajoutez votre premier plat, cela prend 30 secondes." action={<Button>Ajouter un plat</Button>} /></Card>
      </Section>

      <Section title="Sheet / Toast">
        <Button variant="secondary" onClick={() => setOpen(true)}>Ouvrir le sheet</Button>
        <Button variant="secondary" onClick={() => toast("Impossible d'enregistrer. Réessayez.", "danger")}>Toast erreur</Button>
      </Section>

      <Sheet open={open} onClose={() => setOpen(false)} title="Changer le prix" footer={<Button block onClick={() => { setOpen(false); toast("Prix mis à jour", "success"); }}>Enregistrer</Button>}>
        <Input label="Nouveau prix" inputMode="numeric" suffix="FCFA" defaultValue="6000" />
      </Sheet>
    </main>
  );
}

export function DesignShowcase() {
  return <ToastProvider><Inner /></ToastProvider>;
}
