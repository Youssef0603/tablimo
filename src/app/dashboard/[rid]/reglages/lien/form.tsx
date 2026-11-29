"use client";
import { useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { site } from "@/config/site";
import { slugify } from "@/lib/slug";
import { changeSlug } from "@/server/actions/restaurant";

export function SlugForm({ rid, slug }: { rid: string; slug: string }) {
  const [value, setValue] = useState(slug);
  const [error, setError] = useState<string | null>(null);
  const { run, pending } = useAction();
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await run(() => changeSlug(rid, value), { success: "Lien modifié" });
    if (!res.ok) setError(res.error);
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Input label="Lien" value={value} onChange={(e) => setValue(e.target.value)} autoCapitalize="none" spellCheck={false} error={error}
        hint={<span>{site.domain}/<strong className="text-ink">{slugify(value) || "…"}</strong></span>} />
      <p className="rounded-md bg-warning-soft p-3 text-sm text-warning">
        Attention : les QR codes déjà imprimés pointent vers l&apos;ancien lien et ne fonctionneront plus. Réimprimez-les après le changement.
      </p>
      <Button type="submit" size="lg" block loading={pending} disabled={slugify(value) === slug}>Changer le lien</Button>
    </form>
  );
}
