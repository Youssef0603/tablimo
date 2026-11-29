"use client";
import { useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { formatCIPhone } from "@/lib/format";
import { updateRestaurant } from "@/server/actions/restaurant";

type F = { name: string; tagline_fr: string; tagline_en: string; cuisine: string; address: string; maps_url: string; phone: string; whatsapp: string };

export function InfoForm({ rid, initial }: { rid: string; initial: F }) {
  const [f, setF] = useState<F>({ ...initial, phone: initial.phone ? formatCIPhone(initial.phone) : "", whatsapp: initial.whatsapp ? formatCIPhone(initial.whatsapp) : "" });
  const [error, setError] = useState<string | null>(null);
  const { run, pending } = useAction();
  const bind = (k: keyof F) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await run(() => updateRestaurant(rid, f), { success: "Informations enregistrées" });
    if (!res.ok) setError(res.error);
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pb-8" noValidate>
      <Input label="Nom du restaurant" {...bind("name")} maxLength={80} />
      <Input label="Phrase d'accroche" {...bind("tagline_fr")} placeholder="Le vrai goût du maquis" maxLength={120} />
      <Input label="Phrase d'accroche en anglais (facultatif)" {...bind("tagline_en")} maxLength={120} />
      <Input label="Type de cuisine" {...bind("cuisine")} placeholder="Maquis, libanais, café…" maxLength={60} />
      <Input label="Numéro WhatsApp (commandes)" type="tel" inputMode="tel" {...bind("whatsapp")} placeholder="07 07 12 34 56" hint="Les commandes « WhatsApp » arrivent sur ce numéro." />
      <Input label="Téléphone (bouton Appeler)" type="tel" inputMode="tel" {...bind("phone")} placeholder="27 22 12 34 56" />
      <Input label="Adresse" {...bind("address")} placeholder="Rue des Jardins, Cocody Deux-Plateaux" maxLength={200} />
      <Input label="Lien Google Maps (facultatif)" type="url" inputMode="url" {...bind("maps_url")} placeholder="https://maps.app.goo.gl/…" hint="Dans Google Maps : Partager → Copier le lien." />
      {error && <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm font-semibold text-danger">{error}</p>}
      <Button type="submit" size="lg" block loading={pending}>Enregistrer</Button>
    </form>
  );
}
