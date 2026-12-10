"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { IconChevronRight } from "@/components/icons";
import { Button, Card, Input, Sheet } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { useT } from "@/i18n/client";
import { saveBranch } from "@/server/actions/branches";

type Branch = { slug: string; name: string; address: string | null; is_main: boolean };

/** List of locations; each opens its own page (details, hours, menu changes, QR codes). */
export function BranchesEditor({ rid, branches, max, basePath }: { rid: string; branches: Branch[]; max: number; basePath: string }) {
  const t = useT();
  const s = t.settings.branches;
  const router = useRouter();
  const { run, pending } = useAction();
  const [draft, setDraft] = useState<{ name: string; address: string; maps_url: string; phone: string; whatsapp: string } | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const res = await run(() => saveBranch(rid, null, draft), { success: s.saved, refresh: false });
    if (res.ok) { setDraft(null); router.push(`${basePath}/${res.data.slug}`); }
  }
  return (
    <div className="flex flex-col gap-4">
      <Card className="divide-y divide-line">
        {branches.map((b) => (
          <Link key={b.slug} href={`${basePath}/${b.slug}`} className="flex min-h-16 w-full items-center gap-3 px-4 py-2 text-start">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{b.name}{b.is_main && <span className="ms-2 rounded-full bg-surface-muted px-2 py-0.5 text-xs text-ink-muted">{s.main}</span>}</span>
              <span className="block truncate text-sm text-ink-muted">{b.is_main ? s.mainNote : b.address ?? s.noAddress}</span>
            </span>
            <IconChevronRight size={18} className="shrink-0 text-ink-muted" />
          </Link>
        ))}
      </Card>
      {branches.length < max
        ? <Button variant="secondary" onClick={() => setDraft({ name: "", address: "", maps_url: "", phone: "", whatsapp: "" })}>{s.add}</Button>
        : <p className="text-sm text-ink-muted">{s.limit(max)}</p>}
      <Sheet open={draft !== null} onClose={() => setDraft(null)} title={s.new} closeLabel={t.close}
        footer={<Button form="branch-form" type="submit" size="lg" block loading={pending} disabled={!draft?.name.trim()}>{t.save}</Button>}>
        {draft && (
          <form id="branch-form" onSubmit={submit} className="flex flex-col gap-4">
            <Input label={s.name} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder={s.namePlaceholder} maxLength={60} />
            <Input label={s.address} value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} maxLength={200} />
            <Input label={s.mapsUrl} hint={s.mapsHint} type="url" inputMode="url" dir="ltr" value={draft.maps_url} onChange={(e) => setDraft({ ...draft, maps_url: e.target.value })} placeholder={s.mapsPlaceholder} />
            <Input label={s.phone} type="tel" dir="ltr" inputMode="tel" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} placeholder="07 07 12 34 56" />
            <Input label={s.whatsapp} hint={s.whatsappHint} type="tel" dir="ltr" inputMode="tel" value={draft.whatsapp} onChange={(e) => setDraft({ ...draft, whatsapp: e.target.value })} placeholder="07 07 12 34 56" />
          </form>
        )}
      </Sheet>
    </div>
  );
}
