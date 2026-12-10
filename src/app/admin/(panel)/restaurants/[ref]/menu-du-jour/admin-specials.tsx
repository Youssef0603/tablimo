"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { IconX } from "@/components/icons";
import { useAction } from "@/components/dashboard/use-action";
import { PhotoPicker } from "@/components/dashboard/PhotoPicker";
import { Button, Input, fieldClass } from "@/components/ui";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { formatFCFA } from "@/lib/format";
import { imageUrl } from "@/lib/images";
import { addSpecial, copySpecials, deleteSpecial } from "@/server/actions/menu";
import { FormCard, FormSection, table } from "../../../ui";

type Special = { id: string; title_fr: string; description_fr: string | null; price_fcfa: number | null; image: string | null; branch_id?: string | null };
type Dish = { id: string; name: string; nameEn?: string | null; nameAr?: string | null; price: number | null; description: string | null; descriptionEn?: string | null; descriptionAr?: string | null };
const empty = { dishId: "", title: "", desc: "", titleEn: "", descEn: "", titleAr: "", descAr: "", price: "", image: null as string | null };

export function AdminSpecials({ rid, base, day, dayLabel, isTomorrow, yesterday, canCopyYesterday, specials, dishes, location = null }: {
  rid: string; base: string; day: string; dayLabel: string; isTomorrow: boolean; yesterday: string; canCopyYesterday: boolean; specials: Special[]; dishes: Dish[];
  location?: { id: string; name: string } | null;
}) {
  const { run, pending } = useAction();
  const all = useT();
  const t = all.admin.specials;
  const tb = all.settings.branches;
  const [forAll, setForAll] = useState(false);
  const [f, setF] = useState(empty);
  const pick = (id: string) => {
    const d = dishes.find((x) => x.id === id);
    setF(d ? { dishId: id, title: d.name, desc: d.description ?? "", titleEn: d.nameEn ?? "", descEn: d.descriptionEn ?? "", titleAr: d.nameAr ?? "", descAr: d.descriptionAr ?? "", price: d.price != null ? String(d.price) : "", image: null } : { ...f, dishId: "" });
  };
  async function submit(e: FormEvent) {
    e.preventDefault();
    const res = await run(() => addSpecial(rid, { valid_on: day, dish_id: f.dishId || null, title_fr: f.title, description_fr: f.desc, title_en: f.titleEn, description_en: f.descEn, title_ar: f.titleAr, description_ar: f.descAr, image_path: f.dishId ? null : f.image, branch_id: location && !forAll ? location.id : null, price_fcfa: f.price.trim() ? Number(f.price.replace(/\D/g, "")) : null }), { success: t.added });
    if (res.ok) setF(empty);
  }
  const tab = (href: string, label: string, on: boolean) => (
    <Link href={href} aria-current={on ? "page" : undefined} className={on ? "inline-flex h-8 items-center rounded-md bg-surface px-3.5 text-sm font-medium shadow-sm" : "inline-flex h-8 items-center rounded-md px-3.5 text-sm font-medium text-ink-muted hover:text-ink"}>{label}</Link>
  );

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-line bg-surface-muted p-0.5">{tab(base, t.today, !isTomorrow)}{tab(`${base}?jour=demain`, t.tomorrow, isTomorrow)}</div>
        {canCopyYesterday && specials.length === 0 && <Button size="sm" variant="secondary" loading={pending} onClick={() => run(() => copySpecials(rid, yesterday, day, location?.id ?? null), { success: t.copied })}>{t.copyYesterday}</Button>}
      </div>

      <div className={table.card}>
        <div className="border-b border-line px-5 py-4"><h2 className="font-semibold">{t.title(dayLabel)}</h2><p className="text-sm text-ink-muted">{t.hint}</p></div>
        {specials.length === 0 ? <p className="px-5 py-8 text-center text-sm text-ink-muted">{t.empty}</p> : (
          <table className={table.table}>
            <thead className={cn(table.thead, "border-t-0")}><tr><th className={table.th}>{t.cols.dish}</th><th className={cn(table.th, "text-end")}>{t.cols.price}</th><th className={cn(table.th, "w-12")}><span className="sr-only">{t.cols.actions}</span></th></tr></thead>
            <tbody>
              {specials.map((s) => (
                <tr key={s.id} className={table.tr}>
                  <td className={table.td}><div className="flex items-center gap-3">{s.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={imageUrl(s.image, 400)} alt="" className="size-11 shrink-0 rounded-md object-cover" />
                  ) : <span className="size-11 shrink-0 rounded-md bg-surface-muted" />}<div><p className="font-semibold">{s.title_fr}</p>{s.description_fr && <p className="text-[13px] text-ink-muted">{s.description_fr}</p>}{location && <p className="text-xs font-medium text-ink-muted">📍 {s.branch_id ? tb.specialsOnly(location.name) : tb.specialsAllBadge}</p>}</div></div></td>
                  <td className={cn(table.td, "text-end font-medium whitespace-nowrap tabular-nums")}>{s.price_fcfa != null ? formatFCFA(s.price_fcfa) : "—"}</td>
                  <td className={table.td}><button type="button" aria-label={t.remove(s.title_fr)} onClick={() => run(() => deleteSpecial(rid, s.id), { success: t.removed })} className="grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-danger-soft hover:text-danger"><IconX size={16} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <form onSubmit={submit}>
        <FormCard footer={<Button type="submit" size="sm" loading={pending} disabled={!f.title.trim() || (!f.dishId && !f.price.trim())}>{t.add}</Button>}>
          <FormSection title={t.addTitle} hint={t.addHint}>
            <div className="grid gap-4 sm:grid-cols-2">
              {location && (
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <p className="text-sm font-semibold">{tb.specialsFor}</p>
                  <div role="radiogroup" aria-label={tb.specialsFor} className="inline-flex self-start rounded-lg border border-line bg-surface-muted p-0.5">
                    {([[false, tb.specialsOnly(location.name)], [true, tb.specialsAll]] as const).map(([v, label]) => (
                      <button key={String(v)} type="button" role="radio" aria-checked={forAll === v} onClick={() => setForAll(v)}
                        className={forAll === v ? "h-8 rounded-md bg-surface px-3.5 text-sm font-medium shadow-sm" : "h-8 rounded-md px-3.5 text-sm font-medium text-ink-muted hover:text-ink"}>{label}</button>
                    ))}
                  </div>
                </div>
              )}
              {dishes.length > 0 && (
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label htmlFor="sp-dish" className="text-sm font-semibold">{t.fromDish}</label>
                  <select id="sp-dish" value={f.dishId} onChange={(e) => pick(e.target.value)} className={cn(fieldClass, "max-w-md")}>
                    <option value="">{t.custom}</option>
                    {dishes.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
              )}
              <Input label={t.fTitle} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Formule Kedjenou" maxLength={80} />
              <Input label={t.price} inputMode="numeric" suffix="FCFA" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value.replace(/[^\d ]/g, "") })}
                hint={!f.dishId && !f.price.trim() ? t.priceRequired : undefined} />
              <div className="sm:col-span-2"><Input label={t.detail} value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} placeholder="Kedjenou de poulet + attiéké + bissap" maxLength={200} /></div>
              {!f.dishId && (
                <div className="sm:col-span-2">
                  <PhotoPicker restaurantId={rid} kind="dish" value={f.image} label={t.photo} variant="panel" className="max-w-[280px]" onChange={(path) => setF((x) => ({ ...x, image: path }))} />
                  <p className="mt-1.5 text-[13px] text-ink-muted">{t.photoHint}</p>
                </div>
              )}
              <p className="text-sm font-semibold sm:col-span-2">{t.translations}</p>
              <Input label={t.titleEn} value={f.titleEn} onChange={(e) => setF({ ...f, titleEn: e.target.value })} lang="en" maxLength={80} />
              <Input label={t.detailEn} value={f.descEn} onChange={(e) => setF({ ...f, descEn: e.target.value })} lang="en" maxLength={200} />
              <Input label={t.titleAr} value={f.titleAr} onChange={(e) => setF({ ...f, titleAr: e.target.value })} lang="ar" dir="rtl" maxLength={80} />
              <Input label={t.detailAr} value={f.descAr} onChange={(e) => setF({ ...f, descAr: e.target.value })} lang="ar" dir="rtl" maxLength={200} />
            </div>
          </FormSection>
        </FormCard>
      </form>
    </div>
  );
}
