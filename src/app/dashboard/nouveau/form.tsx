"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import { site } from "@/config/site";
import { useErrorText, useT } from "@/i18n/client";
import { slugify } from "@/lib/slug";
import { checkSlug, createRestaurant } from "@/server/actions/restaurant";

export function OnboardingForm() {
  const router = useRouter();
  const t = useT();
  const errText = useErrorText();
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
    if (slugState === "taken") { setError(t.onboarding.linkTakenSubmit); return; }
    setLoading(true);
    const res = await createRestaurant({ name, slug: effectiveSlug, whatsapp });
    setLoading(false);
    if (!res.ok) { setError(errText(res.error)); return; }
    router.replace(`/dashboard/${res.data.id}`);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <Input label={t.onboarding.name} placeholder={t.onboarding.namePlaceholder} value={name} onChange={(e) => setName(e.target.value)} required autoFocus maxLength={80} />
      <div className="flex flex-col gap-1.5">
        <Input
          label={t.onboarding.link}
          value={slugTouched ? slug : effectiveSlug}
          onChange={(e) => { setSlugTouched(true); setSlug(e.target.value); }}
          hint={<span dir="ltr">{site.domain}/<strong className="text-ink">{effectiveSlug || "votre-restaurant"}</strong></span>}
          error={slugState === "taken" ? t.onboarding.linkTaken : null}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
        {slugState === "ok" && <p className="text-sm font-semibold text-success">{t.onboarding.available}</p>}
      </div>
      <Input
        label={t.onboarding.whatsapp}
        type="tel"
        inputMode="tel"
        placeholder="07 07 12 34 56"
        value={whatsapp}
        onChange={(e) => setWhatsapp(e.target.value)}
        hint={t.onboarding.whatsappHint}
      />
      {error && <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm font-semibold text-danger">{error}</p>}
      <Button type="submit" size="lg" block loading={loading} disabled={name.trim().length < 2}>{t.onboarding.submit}</Button>
    </form>
  );
}
