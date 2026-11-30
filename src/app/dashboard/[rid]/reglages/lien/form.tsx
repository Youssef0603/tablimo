"use client";
import { usePathname, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { site } from "@/config/site";
import { useT } from "@/i18n/client";
import { slugify } from "@/lib/slug";
import { changeSlug } from "@/server/actions/restaurant";

export function SlugForm({ rid, slug }: { rid: string; slug: string }) {
  const s = useT().settings.link;
  const router = useRouter();
  const pathname = usePathname();
  const [value, setValue] = useState(slug);
  const [error, setError] = useState<string | null>(null);
  const { run, pending } = useAction();
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await run(() => changeSlug(rid, value), { success: s.changed });
    if (!res.ok) { setError(res.error); return; }
    // The dashboard address contains the link: follow it.
    router.replace(pathname.replace(`/dashboard/${slug}`, `/dashboard/${res.data.slug}`));
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Input label={s.label} value={value} onChange={(e) => setValue(e.target.value)} autoCapitalize="none" spellCheck={false} dir="ltr" error={error}
        hint={<bdi dir="ltr">{site.domain}/<strong className="text-ink">{slugify(value) || "…"}</strong></bdi>} />
      <p className="rounded-md bg-warning-soft p-3 text-sm text-warning">{s.warning}</p>
      <Button type="submit" size="lg" block loading={pending} disabled={slugify(value) === slug}>{s.submit}</Button>
    </form>
  );
}
