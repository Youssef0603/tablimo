"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import { site } from "@/config/site";
import { slugify } from "@/lib/slug";
import { checkSlug, createRestaurant } from "@/server/actions/restaurant";

export function OnboardingForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [whatsapp, setWhatsapp] = useState("");
  const [slugState, setSlugState] = useState<"idle" | "checking" | "ok" | "taken">("idle");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const effectiveSlug = slugTouched ? slugify(slug) : slugify(name);

  useEffect(() => {
    if (effectiveSlug.length < 3) { setSlugState("idle"); return; }
    setSlugState("checking");
    const id = setTimeout(async () => {
      const res = await checkSlug(effectiveSlug).catch(() => null);
      setSlugState(res?.available ? "ok" : "taken");
    }, 400);
    return () => clearTimeout(id);
  }, [effectiveSlug]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (slugState === "taken") { setError("Ce lien est déjà pris. Choisissez-en un autre."); return; }
    setLoading(true);
    const res = await createRestaurant({ name, slug: effectiveSlug, whatsapp });
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    router.replace(`/dashboard/${res.data.id}`);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <Input label="Nom du restaurant" placeholder="Maquis Chez Tantie Awa" value={name} onChange={(e) => setName(e.target.value)} required autoFocus maxLength={80} />
      <div className="flex flex-col gap-1.5">
        <Input
          label="Lien de votre menu"
          value={slugTouched ? slug : effectiveSlug}
          onChange={(e) => { setSlugTouched(true); setSlug(e.target.value); }}
          hint={<span>{site.domain}/<strong className="text-ink">{effectiveSlug || "votre-restaurant"}</strong></span>}
          error={slugState === "taken" ? "Ce lien est déjà pris ou réservé." : null}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
        {slugState === "ok" && <p className="text-sm font-semibold text-success">✓ Disponible</p>}
      </div>
      <Input
        label="Numéro WhatsApp pour les commandes"
        type="tel"
        inputMode="tel"
        placeholder="07 07 12 34 56"
        value={whatsapp}
        onChange={(e) => setWhatsapp(e.target.value)}
        hint="Vos clients pourront vous envoyer leur commande. Facultatif."
      />
      {error && <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm font-semibold text-danger">{error}</p>}
      <Button type="submit" size="lg" block loading={loading} disabled={name.trim().length < 2}>Créer mon restaurant</Button>
    </form>
  );
}
