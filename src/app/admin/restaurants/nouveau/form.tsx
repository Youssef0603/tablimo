"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import { normalizeCIPhone } from "@/lib/format";
import { slugify } from "@/lib/slug";
import { adminCreateRestaurant } from "@/server/actions/admin";
import { AccessShare } from "../[id]/access";

export function NewRestaurantForm() {
  const router = useRouter();
  const [f, setF] = useState({ name: "", slug: "", whatsapp: "", email: "", phone: "" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState<{ id: string; password: string } | null>(null);
  const bind = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });
  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null);
    const res = await adminCreateRestaurant({ ...f, email: f.email || null, phone: f.phone || null });
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    if (res.data.password) { setCreated({ id: res.data.id, password: res.data.password }); return; }
    router.push(`/admin/restaurants/${res.data.id}`);
  }
  if (created) {
    return (
      <div className="flex max-w-md flex-col gap-4 rounded-card bg-surface p-5 shadow-card">
        <p className="text-lg font-bold">Restaurant créé ✓</p>
        <p className="text-[15px] text-ink-muted">Donnez ces identifiants au propriétaire. Il pourra changer son mot de passe dans « Mon compte ».</p>
        <dl className="rounded-md bg-surface-muted p-4 text-[15px]">
          <dt className="text-ink-muted">Identifiant</dt><dd className="mb-2 font-bold">{f.phone || f.email}</dd>
          <dt className="text-ink-muted">Mot de passe temporaire</dt><dd className="font-mono text-lg font-bold">{created.password}</dd>
        </dl>
        <AccessShare restaurant={f.name} owner={{ email: f.email || null, phone: normalizeCIPhone(f.phone) }} password={created.password}
          sendTo={normalizeCIPhone(f.phone) ?? normalizeCIPhone(f.whatsapp)} />
        <Button variant="secondary" onClick={() => router.push(`/admin/restaurants/${created.id}`)}>Ouvrir le restaurant</Button>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="flex max-w-md flex-col gap-4" noValidate>
      <Input label="Nom du restaurant" {...bind("name")} />
      <Input label="Lien" {...bind("slug")} placeholder={slugify(f.name) || "chez-tantie-awa"} hint="Laisser vide pour le générer depuis le nom." />
      <Input label="WhatsApp du restaurant" type="tel" {...bind("whatsapp")} placeholder="07 07 12 34 56" />
      <fieldset className="flex flex-col gap-3 rounded-card border border-line p-4">
        <legend className="px-1 text-sm font-semibold">Propriétaire (facultatif)</legend>
        <Input label="E-mail" type="email" {...bind("email")} />
        <Input label="ou téléphone" type="tel" {...bind("phone")} placeholder="07 07 12 34 56" />
      </fieldset>
      {error && <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm font-semibold text-danger">{error}</p>}
      <Button type="submit" size="lg" loading={loading}>Créer le restaurant</Button>
    </form>
  );
}
