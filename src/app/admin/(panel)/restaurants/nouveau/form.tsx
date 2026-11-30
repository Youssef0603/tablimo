"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { IconCheck } from "@/components/icons";
import { Button, Input } from "@/components/ui";
import { site } from "@/config/site";
import { normalizeCIPhone } from "@/lib/format";
import { slugify } from "@/lib/slug";
import { adminCheckSlug, adminCreateRestaurant } from "@/server/actions/admin";
import { AccessShare } from "../[ref]/access";
import { adminRestaurantPath } from "../../paths";
import { FormCard, FormSection } from "../../ui";

type F = { name: string; slug: string; whatsapp: string; ownerName: string; phone: string; email: string };

export function NewRestaurantForm() {
  const router = useRouter();
  const [f, setF] = useState<F>({ name: "", slug: "", whatsapp: "", ownerName: "", phone: "", email: "" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState<{ id: string; slug: string; password?: string } | null>(null);
  const [slugState, setSlugState] = useState<{ slug: string; available: boolean } | null>(null);
  const bind = (k: keyof F) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });
  const slug = slugify(f.slug || f.name);

  // Live check of the menu link, shortly after typing stops.
  useEffect(() => {
    if (slug.length < 3) { setSlugState(null); return; }
    const t = setTimeout(() => { adminCheckSlug(slug).then(setSlugState).catch(() => setSlugState(null)); }, 350);
    return () => clearTimeout(t);
  }, [slug]);

  const phoneOk = !f.phone.trim() || Boolean(normalizeCIPhone(f.phone));
  const waOk = !f.whatsapp.trim() || Boolean(normalizeCIPhone(f.whatsapp));
  const canSubmit = f.name.trim().length >= 2 && (f.phone.trim() || f.email.trim()) && phoneOk && waOk && slugState?.available !== false;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null);
    const res = await adminCreateRestaurant({ name: f.name, slug, whatsapp: f.whatsapp || f.phone, email: f.email || null, phone: f.phone || null, fullName: f.ownerName || null });
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setCreated(res.data);
  }

  if (created) {
    return (
      <FormCard footer={<Link href={adminRestaurantPath(created, "/menu")} className="inline-flex h-10 items-center rounded-lg bg-ink px-4 text-sm font-semibold text-canvas hover:opacity-90">Remplir le menu</Link>}>
        <FormSection title="Restaurant créé" hint="Il n'est pas encore en ligne : remplissez le menu, enregistrez le paiement puis mettez-le en ligne.">
          <p className="flex items-center gap-2 font-semibold"><span className="grid size-6 place-items-center rounded-full bg-success text-white"><IconCheck size={14} strokeWidth={3} /></span>{f.name}</p>
          <p className="mt-1 text-sm text-ink-muted" dir="ltr">{site.domain}/{slugState?.slug ?? slug}</p>
        </FormSection>
        <FormSection title="Accès du propriétaire" hint={created.password ? "Ce mot de passe ne s'affiche qu'une fois. Envoyez-le maintenant, ou plus tard depuis la fiche (un nouveau sera créé)." : "Ce propriétaire avait déjà un compte : il garde son mot de passe."}>
          {created.password ? (
            <div className="flex max-w-md flex-col gap-3">
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 rounded-lg border border-line bg-surface-muted/50 p-4 text-sm">
                <dt className="text-ink-muted">Identifiant</dt><dd className="font-medium" dir="ltr">{f.phone || f.email}</dd>
                <dt className="text-ink-muted">Mot de passe</dt><dd className="font-mono font-semibold">{created.password}</dd>
              </dl>
              <AccessShare restaurant={f.name} owner={{ email: f.email || null, phone: normalizeCIPhone(f.phone) }} password={created.password}
                sendTo={normalizeCIPhone(f.phone) ?? normalizeCIPhone(f.whatsapp)} />
            </div>
          ) : <Link href={adminRestaurantPath(created)} className="text-sm font-medium underline">Ouvrir la fiche</Link>}
        </FormSection>
      </FormCard>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <FormCard footer={<>
        {error && <p role="alert" className="me-auto text-sm font-medium text-danger">{error}</p>}
        <Button variant="secondary" size="sm" onClick={() => router.push("/admin")}>Annuler</Button>
        <Button type="submit" size="sm" loading={loading} disabled={!canSubmit}>Créer le restaurant</Button>
      </>}>
        <FormSection title="Restaurant" hint="Le nom affiché en haut du menu et le lien que les clients ouvrent.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Nom du restaurant" {...bind("name")} placeholder="Maquis Chez Tantie Awa" maxLength={80} autoFocus />
            <Input label="Lien du menu" {...bind("slug")} placeholder={slugify(f.name) || "chez-tantie-awa"} dir="ltr" autoCapitalize="none" spellCheck={false}
              hint={slug ? <span dir="ltr">{site.domain}/<strong className="text-ink">{slug}</strong>{slugState && (slugState.available ? <span className="ms-2 text-success">✓ disponible</span> : <span className="ms-2 text-danger">déjà pris</span>)}</span> : "Généré à partir du nom."} />
          </div>
        </FormSection>
        <FormSection title="Commandes" hint="Les commandes WhatsApp des clients arrivent sur ce numéro. Par défaut, celui du propriétaire.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="WhatsApp du restaurant" type="tel" {...bind("whatsapp")} placeholder={f.phone || "07 07 12 34 56"} error={waOk ? undefined : "Numéro invalide : 10 chiffres."} />
          </div>
        </FormSection>
        <FormSection title="Propriétaire" hint="Il se connectera avec ce numéro (ou cet e-mail) pour modifier son menu. Un mot de passe temporaire est créé.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Nom" {...bind("ownerName")} placeholder="Awa Koné" maxLength={80} />
            <Input label="Téléphone" type="tel" {...bind("phone")} placeholder="07 07 12 34 56" error={phoneOk ? undefined : "Numéro invalide : 10 chiffres."} />
            <Input label="E-mail (facultatif)" type="email" {...bind("email")} placeholder="nom@exemple.ci" hint="Seulement s'il n'a pas de téléphone." />
          </div>
        </FormSection>
      </FormCard>
    </form>
  );
}
