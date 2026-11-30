"use client";
import { useState, type CSSProperties } from "react";
import { PhotoPicker } from "@/components/dashboard/PhotoPicker";
import { useAction } from "@/components/dashboard/use-action";
import { Button, fieldClass } from "@/components/ui";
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
  const initial = { accent: accent.toUpperCase(), theme, bg: background?.toUpperCase() ?? null, locale: defaultLocale };
  const [v, setV] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [photos, setPhotos] = useState({ logo, cover });
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);
  const look = menuTheme(v.accent, v.theme, v.bg);

  async function save() {
    const res = await run(() => updateRestaurant(rid, { accent_color: v.accent, menu_theme: v.theme, menu_bg: v.bg, default_locale: v.locale }), { success: "Apparence enregistrée" });
    if (res.ok) setSaved(v);
  }
  const savePhoto = (kind: "logo" | "cover") => (path: string | null) => {
    setPhotos((p) => ({ ...p, [kind]: path }));
    return run(() => updateRestaurant(rid, kind === "logo" ? { logo_path: path } : { cover_path: path }), { success: kind === "logo" ? "Logo enregistré" : "Couverture enregistrée" }).then(() => {});
  };

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <FormCard footer={<>
        {dirty && <span className="me-auto text-sm text-ink-muted">Modifications non enregistrées</span>}
        <Button variant="secondary" size="sm" disabled={!dirty || pending} onClick={() => setV(saved)}>Annuler</Button>
        <Button size="sm" loading={pending} disabled={!dirty} onClick={save}>Enregistrer</Button>
      </>}>
        <FormSection title="Logo et couverture" hint="Enregistrés dès l'envoi. La couverture s'affiche en haut du menu (format paysage).">
          <div className="grid gap-6 lg:grid-cols-2">
            <PhotoPicker restaurantId={rid} kind="logo" value={photos.logo} aspect={1} round label="Logo" onChange={savePhoto("logo")} />
            <PhotoPicker restaurantId={rid} kind="cover" value={photos.cover} aspect={16 / 9} label="Photo de couverture" onChange={savePhoto("cover")} />
          </div>
        </FormSection>
        <FormSection title="Couleur principale" hint="Boutons, prix et éléments mis en avant. Assombrie automatiquement si nécessaire pour rester lisible.">
          <ColorPicker label="Couleur" value={v.accent} presets={ACCENTS} onChange={(c) => setV({ ...v, accent: c ?? v.accent })} />
        </FormSection>
        <FormSection title="Fond du menu" hint="Facultatif. Le texte et les cartes s'adaptent pour rester lisibles.">
          <div className="flex flex-col gap-4">
            <ColorPicker label="Fond" value={v.bg} presets={BACKGROUNDS} allowNone noneLabel="Standard" onChange={(c) => setV({ ...v, bg: c })} />
            {!v.bg && <Segmented label="Style" value={v.theme} onChange={(t) => setV({ ...v, theme: t })} options={[{ id: "light", label: "Clair" }, { id: "dark", label: "Sombre" }]} />}
          </div>
        </FormSection>
        <FormSection title="Langue à l'ouverture" hint="Les clients peuvent changer de langue sur le menu.">
          <select value={v.locale} onChange={(e) => setV({ ...v, locale: e.target.value as Locale })} className={`${fieldClass} max-w-xs`} aria-label="Langue par défaut">
            <option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option>
          </select>
        </FormSection>
      </FormCard>

      <aside className="xl:sticky xl:top-24">
        <p className="mb-2 text-sm font-semibold">Aperçu</p>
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
              <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-on-accent">Plats</span>
              <span className="rounded-full bg-surface-muted px-3 py-1 text-xs font-semibold">Boissons</span>
            </div>
            <p className="text-xs font-bold tracking-wider text-accent-text uppercase">Menu du jour</p>
            {["Poulet braisé", "Garba"].map((d, i) => (
              <div key={d} className="flex items-center justify-between gap-2 rounded-xl bg-surface p-2.5 shadow-card">
                <div><p className="text-sm font-semibold">{d}</p><p className="text-xs text-ink-muted">Description du plat</p></div>
                <p className="text-sm font-bold">{i ? "1 000" : "4 000"} FCFA</p>
              </div>
            ))}
            <span className="mt-1 rounded-full bg-accent py-2 text-center text-xs font-semibold text-on-accent">Voir ma sélection</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
