"use client";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { IconPlus, IconX } from "@/components/icons";
import { useAction } from "@/components/dashboard/use-action";
import { Button, Input } from "@/components/ui";
import { site } from "@/config/site";
import { useT } from "@/i18n/client";
import { formatCIPhone } from "@/lib/format";
import { slugify } from "@/lib/slug";
import { changeSlug, setOpeningHours, updateRestaurant } from "@/server/actions/restaurant";
import { Switch } from "../../../controls";
import { FormCard, FormSection } from "../../../ui";

type Info = { name: string; tagline_fr: string; tagline_en: string; tagline_ar: string; cuisine: string; address: string; maps_url: string; phone: string; whatsapp: string };

function SaveBar({ dirty, pending, onCancel, onSave, error }: { dirty: boolean; pending: boolean; onCancel: () => void; onSave: () => void; error?: string | null }) {
  const t = useT().admin;
  return <>
    {error ? <p role="alert" className="me-auto text-sm font-medium text-danger">{error}</p> : dirty && <span className="me-auto text-sm text-ink-muted">{t.unsaved}</span>}
    <Button variant="secondary" size="sm" disabled={!dirty || pending} onClick={onCancel}>{t.cancel}</Button>
    <Button size="sm" loading={pending} disabled={!dirty} onClick={onSave}>{t.save}</Button>
  </>;
}

export function AdminInfo({ rid, initial }: { rid: string; initial: Info }) {
  const start = { ...initial, phone: initial.phone ? formatCIPhone(initial.phone) : "", whatsapp: initial.whatsapp ? formatCIPhone(initial.whatsapp) : "" };
  const [f, setF] = useState(start);
  const [saved, setSaved] = useState(start);
  const [error, setError] = useState<string | null>(null);
  const { run, pending } = useAction();
  const ta = useT().admin;
  const t = ta.info;
  const bind = (k: keyof Info) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });
  async function save() {
    setError(null);
    const res = await run(() => updateRestaurant(rid, f), { success: t.saved });
    if (res.ok) setSaved(f); else setError(res.error);
  }
  return (
    <FormCard footer={<SaveBar dirty={JSON.stringify(f) !== JSON.stringify(saved)} pending={pending} error={error} onCancel={() => setF(saved)} onSave={save} />}>
      <FormSection title={t.identity} hint={t.identityHint}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label={t.restaurantName} {...bind("name")} maxLength={80} />
          <Input label={t.cuisine} {...bind("cuisine")} placeholder={t.cuisinePlaceholder} maxLength={60} />
        </div>
      </FormSection>
      <FormSection title={t.tagline} hint={t.taglineHint}>
        <div className="grid gap-4">
          <Input label={t.french} {...bind("tagline_fr")} placeholder="Le vrai goût du maquis" maxLength={120} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label={t.english} {...bind("tagline_en")} lang="en" dir="ltr" maxLength={120} />
            <Input label={t.arabic} {...bind("tagline_ar")} lang="ar" dir="rtl" maxLength={120} />
          </div>
        </div>
      </FormSection>
      <FormSection title={t.contact} hint={t.contactHint}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label={t.whatsapp} type="tel" {...bind("whatsapp")} placeholder="07 07 12 34 56" />
          <Input label={ta.phone} type="tel" {...bind("phone")} placeholder="27 22 12 34 56" />
        </div>
      </FormSection>
      <FormSection title={t.address} hint={t.addressHint}>
        <div className="grid gap-4">
          <Input label={t.address} {...bind("address")} placeholder={t.addressPlaceholder} maxLength={200} />
          <Input label={t.maps} type="url" {...bind("maps_url")} placeholder="https://maps.app.goo.gl/…" />
        </div>
      </FormSection>
    </FormCard>
  );
}

export function AdminSlug({ rid, slug }: { rid: string; slug: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [value, setValue] = useState(slug);
  const [current, setCurrent] = useState(slug);
  const [error, setError] = useState<string | null>(null);
  const { run, pending } = useAction();
  const t = useT().admin.info;
  const next = slugify(value);
  async function save() {
    setError(null);
    const res = await run(() => changeSlug(rid, value), { success: t.linkChanged });
    if (!res.ok) { setError(res.error); return; }
    setCurrent(res.data.slug); setValue(res.data.slug);
    // This page's address contains the link: follow it.
    router.replace(pathname.replace(`/restaurants/${current}`, `/restaurants/${res.data.slug}`));
  }
  return (
    <FormCard footer={<SaveBar dirty={next !== current} pending={pending} error={error} onCancel={() => setValue(current)} onSave={save} />}>
      <FormSection title={t.link} hint={t.linkHint}>
        <div className="max-w-md">
          <Input label={t.linkLabel} value={value} onChange={(e) => setValue(e.target.value)} dir="ltr" autoCapitalize="none" spellCheck={false}
            hint={<span dir="ltr">{site.domain}/<strong className="text-ink">{next || "…"}</strong></span>} />
        </div>
      </FormSection>
    </FormCard>
  );
}

type Slot = { opens_at: string; closes_at: string };
const timeClass = "h-9 w-[7.5rem] rounded-lg border border-line-strong bg-surface px-2.5 text-sm tabular-nums";

export function AdminHours({ rid, initial }: { rid: string; initial: { weekday: number; opens_at: string; closes_at: string }[] }) {
  const t = useT().admin.info;
  const DAYS = t.days;
  const build = () => [0, 1, 2, 3, 4, 5, 6].map((_, d) => initial.filter((s) => s.weekday === d).map(({ opens_at, closes_at }) => ({ opens_at, closes_at })));
  const [week, setWeek] = useState<Slot[][]>(build);
  const [saved, setSaved] = useState<Slot[][]>(build);
  const [error, setError] = useState<string | null>(null);
  const { run, pending } = useAction();
  const update = (d: number, slots: Slot[]) => setWeek((w) => w.map((x, i) => (i === d ? slots : x)));
  async function save() {
    setError(null);
    const res = await run(() => setOpeningHours(rid, week.flatMap((slots, weekday) => slots.map((s) => ({ weekday, ...s })))), { success: t.hoursSaved });
    if (res.ok) setSaved(week); else setError(res.error);
  }
  return (
    <FormCard footer={<SaveBar dirty={JSON.stringify(week) !== JSON.stringify(saved)} pending={pending} error={error} onCancel={() => setWeek(saved)} onSave={save} />}>
      <FormSection title={t.hours} hint={<>{t.hoursHint}<button type="button" disabled={week[0]!.length === 0} onClick={() => setWeek(week.map(() => week[0]!.map((s) => ({ ...s }))))} className="mt-3 block font-medium text-ink underline disabled:opacity-40">{t.copyMonday}</button></>}>
        <ul className="divide-y divide-line rounded-lg border border-line">
          {DAYS.map((label, d) => {
            const open = week[d]!.length > 0;
            return (
              <li key={label} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
                <div className="flex w-32 items-center gap-3">
                  <Switch label={t.open(label)} checked={open} onChange={(v) => update(d, v ? [{ opens_at: "11:00", closes_at: "23:00" }] : [])} />
                  <span className="text-sm font-medium">{label}</span>
                </div>
                {!open ? <span className="text-sm text-ink-muted">{t.closed}</span> : (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    {week[d]!.map((s, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <input type="time" aria-label={t.opens(label)} value={s.opens_at} className={timeClass} onChange={(e) => update(d, week[d]!.map((x, j) => (j === i ? { ...x, opens_at: e.target.value } : x)))} />
                        <span aria-hidden className="text-ink-muted">–</span>
                        <input type="time" aria-label={t.closes(label)} value={s.closes_at} className={timeClass} onChange={(e) => update(d, week[d]!.map((x, j) => (j === i ? { ...x, closes_at: e.target.value } : x)))} />
                        {week[d]!.length > 1 && <button type="button" aria-label={t.removeSlot(label)} onClick={() => update(d, week[d]!.filter((_, j) => j !== i))} className="grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-surface-muted"><IconX size={15} /></button>}
                      </div>
                    ))}
                    {week[d]!.length < 3 && <button type="button" onClick={() => update(d, [...week[d]!, { opens_at: "18:00", closes_at: "23:00" }])} className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-sm font-medium text-ink-muted hover:bg-surface-muted hover:text-ink"><IconPlus size={15} /> {t.slot}</button>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </FormSection>
    </FormCard>
  );
}
