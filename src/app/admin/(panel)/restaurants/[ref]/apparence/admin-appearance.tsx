"use client";
import { useState, type CSSProperties } from "react";
import { PhotoPicker } from "@/components/dashboard/PhotoPicker";
import { useAction } from "@/components/dashboard/use-action";
import { Button, fieldClass } from "@/components/ui";
import { useT } from "@/i18n/client";
import { menuTheme } from "@/lib/color";
import { imageUrl } from "@/lib/images";
import { updateRestaurant } from "@/server/actions/restaurant";
import { ColorPicker, Segmented } from "../../../controls";
import { FormCard, FormSection } from "../../../ui";

const ACCENTS = ["#D35400", "#C0392B", "#B03A5B", "#7D3C98", "#1F4E8C", "#0E7C86", "#1F6F50", "#5D7A1F", "#B7950B", "#6B4226", "#2C3E50", "#1C1A17"];
const BACKGROUNDS = ["#FFF8EC", "#F3EBDD", "#EDF3EA", "#10241A", "#211712", "#111A2E"];
type Locale = "fr" | "en" | "ar";

export function AdminAppearance({ rid, name, logo, cover, accent, theme, background, defaultLocale }: {
  rid: string; name: string; logo: string | null; cover: string | null; accent: string; theme: "light" | "dark"; background: string | null; defaultLocale: Locale;
}) {
  const { run, pending } = useAction();
  const ta = useT().admin;
  const t = ta.look;
  const initial = { accent: accent.toUpperCase(), theme, bg: background?.toUpperCase() ?? null, locale: defaultLocale };
  const [v, setV] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [photos, setPhotos] = useState({ logo, cover });
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);
  const look = menuTheme(v.accent, v.theme, v.bg);

  async function save() {
    const res = await run(() => updateRestaurant(rid, { accent_color: v.accent, menu_theme: v.theme, menu_bg: v.bg, default_locale: v.locale }), { success: t.saved });
    if (res.ok) setSaved(v);
  }
  const savePhoto = (kind: "logo" | "cover") => (path: string | null) => {
    setPhotos((p) => ({ ...p, [kind]: path }));
    return run(() => updateRestaurant(rid, kind === "logo" ? { logo_path: path } : { cover_path: path }), { success: kind === "logo" ? t.logoSaved : t.coverSaved }).then(() => {});
  };

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <FormCard footer={<>
        {dirty && <span className="me-auto text-sm text-ink-muted">{ta.unsaved}</span>}
        <Button variant="secondary" size="sm" disabled={!dirty || pending} onClick={() => setV(saved)}>{ta.cancel}</Button>
        <Button size="sm" loading={pending} disabled={!dirty} onClick={save}>{ta.save}</Button>
      </>}>
        <FormSection title={t.photos} hint={t.photosHint}>
          <div className="grid items-start gap-5 sm:grid-cols-[176px_minmax(0,1fr)]">
            <PhotoPicker variant="panel" restaurantId={rid} kind="logo" value={photos.logo} aspect={1} round label={t.logo} onChange={savePhoto("logo")} />
            <PhotoPicker variant="panel" restaurantId={rid} kind="cover" value={photos.cover} aspect={16 / 9} label={t.cover} onChange={savePhoto("cover")} className="max-w-md" />
          </div>
        </FormSection>
        <FormSection title={t.accent} hint={t.accentHint}>
          <ColorPicker label={t.color} value={v.accent} presets={ACCENTS} onChange={(c) => setV({ ...v, accent: c ?? v.accent })} />
        </FormSection>
        <FormSection title={t.bg} hint={t.bgHint}>
          <div className="flex flex-col items-start gap-4">
            <ColorPicker label={t.bgLabel} value={v.bg} presets={BACKGROUNDS} allowNone noneLabel={t.standard} onChange={(c) => setV({ ...v, bg: c })} />
            {!v.bg && <Segmented label={t.style} value={v.theme} onChange={(th) => setV({ ...v, theme: th })} options={[{ id: "light", label: t.light }, { id: "dark", label: t.dark }]} />}
          </div>
        </FormSection>
        <FormSection title={t.language} hint={t.languageHint}>
          <select value={v.locale} onChange={(e) => setV({ ...v, locale: e.target.value as Locale })} className={`${fieldClass} max-w-xs`} aria-label={t.languageLabel}>
            <option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option>
          </select>
        </FormSection>
      </FormCard>

      <aside className="xl:sticky xl:top-24">
        <p className="mb-2 text-sm font-semibold">{t.preview}</p>
        <div data-theme={look.mode} style={look.vars as CSSProperties} className="overflow-hidden rounded-[28px] border-[6px] border-[#141518] bg-canvas text-ink shadow-raised">
          <div className="relative h-28 bg-accent">
            {photos.cover && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageUrl(photos.cover, 800)} alt="" className="absolute inset-0 size-full object-cover" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
            <p className="absolute bottom-2 start-3 text-base font-bold text-white">{name}</p>
          </div>
          <div className="flex flex-col gap-3 p-3">
            <div className="flex gap-1.5">
              <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-on-accent">{t.sampleCats[0]}</span>
              <span className="rounded-full bg-surface-muted px-3 py-1 text-xs font-semibold">{t.sampleCats[1]}</span>
            </div>
            <p className="text-xs font-bold tracking-wider text-accent-text uppercase">{t.sampleSpecial}</p>
            {t.sampleDishes.map((d, i) => (
              <div key={d} className="flex items-center justify-between gap-2 rounded-xl bg-surface p-2.5 shadow-card">
                <div><p className="text-sm font-semibold">{d}</p><p className="text-xs text-ink-muted">{t.sampleDesc}</p></div>
                <p className="text-sm font-bold">{i ? "1 000" : "4 000"} FCFA</p>
              </div>
            ))}
            <span className="mt-1 rounded-full bg-accent py-2 text-center text-xs font-semibold text-on-accent">{t.sampleSelection}</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
