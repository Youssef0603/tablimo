"use client";
import { useState, type CSSProperties } from "react";
import { PhotoPicker } from "@/components/dashboard/PhotoPicker";
import { useAction } from "@/components/dashboard/use-action";
import { Button, Card, Tabs, fieldClass } from "@/components/ui";
import { useT } from "@/i18n/client";
import { accentTheme, menuTheme } from "@/lib/color";
import { cn } from "@/lib/cn";
import { updateRestaurant } from "@/server/actions/restaurant";

const PRESETS = ["#D35400", "#C0392B", "#B03A5B", "#7D3C98", "#1F4E8C", "#0E7C86", "#1F6F50", "#5D7A1F", "#B7950B", "#6B4226", "#2C3E50", "#1C1A17"];
/** Backgrounds that suit restaurants: cream, sand, sage, deep green, coffee, night blue. */
const BG_PRESETS = ["#FFF8EC", "#F3EBDD", "#EDF3EA", "#10241A", "#211712", "#111A2E"];
type MenuLocale = "fr" | "en" | "ar";
/** Each language in its own name (not translated). */
const LOCALE_NAMES: Record<MenuLocale, string> = { fr: "Français", en: "English", ar: "العربية" };

export function AppearanceForm({ rid, logo, cover, accent, name, theme: initialTheme, background, defaultLocale }: {
  rid: string; logo: string | null; cover: string | null; accent: string; name: string; theme: "light" | "dark"; background: string | null; defaultLocale: MenuLocale;
}) {
  const t = useT();
  const s = t.settings.appearance;
  const { run, pending } = useAction();
  const [color, setColor] = useState(accent.toUpperCase());
  const [mode, setMode] = useState(initialTheme);
  const [locale, setLocale] = useState<MenuLocale>(defaultLocale);
  const initialBg = background?.toUpperCase() ?? null;
  const [bg, setBg] = useState<string | null>(initialBg);
  const theme = accentTheme(color, mode);
  const look = menuTheme(color, mode, bg);
  const preview = look.vars as CSSProperties;
  const unchanged = color === accent.toUpperCase() && bg === initialBg && mode === initialTheme && locale === defaultLocale;

  return (
    <div className="flex flex-col gap-6 pb-8">
      <Card className="flex flex-col gap-5 p-4">
        <PhotoPicker restaurantId={rid} kind="logo" value={logo} aspect={1} round label={s.logo} onChange={(p) => run(() => updateRestaurant(rid, { logo_path: p }), { success: s.logoSaved }).then(() => {})} />
        <PhotoPicker restaurantId={rid} kind="cover" value={cover} aspect={16 / 9} label={s.cover} onChange={(p) => run(() => updateRestaurant(rid, { cover_path: p }), { success: s.coverSaved }).then(() => {})} />
      </Card>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-semibold">{s.color}</legend>
        <div className="flex flex-wrap gap-2.5">
          {PRESETS.map((c) => (
            <button key={c} type="button" aria-label={s.colorN(c)} aria-pressed={color === c} onClick={() => setColor(c)}
              className={cn("size-11 shrink-0 rounded-full border border-black/10 lg:size-9", color === c && "ring-2 ring-ink ring-offset-2 ring-offset-canvas")} style={{ background: c }} />
          ))}
        </div>
        <label className="flex min-h-12 items-center gap-3 text-sm font-semibold">
          <input type="color" value={color} onChange={(e) => setColor(e.target.value.toUpperCase())} className="size-11 cursor-pointer rounded-md border border-line-strong bg-surface lg:size-9" />
          {s.otherColor(color)}
        </label>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-semibold">{s.bgColor}</legend>
        <div className="flex flex-wrap gap-2.5">
          {BG_PRESETS.map((c) => (
            <button key={c} type="button" aria-label={s.colorN(c)} aria-pressed={bg === c} onClick={() => setBg(c)}
              className={cn("size-11 shrink-0 rounded-full border border-line-strong lg:size-9", bg === c && "ring-2 ring-ink ring-offset-2 ring-offset-canvas")} style={{ background: c }} />
          ))}
        </div>
        <label className="flex min-h-12 items-center gap-3 text-sm font-semibold">
          <input type="color" value={bg ?? "#FFFFFF"} onChange={(e) => setBg(e.target.value.toUpperCase())} className="size-11 cursor-pointer rounded-md border border-line-strong bg-surface lg:size-9" />
          {bg ? s.otherColor(bg) : s.bgCustom}
        </label>
        {bg && <button type="button" onClick={() => setBg(null)} className="min-h-11 self-start rounded-full bg-surface-muted px-4 text-sm font-semibold">{s.bgStandard}</button>}
      </fieldset>

      {!bg && <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold">{s.style}</legend>
        <Tabs label={s.style} value={mode} onChange={(v) => setMode(v as "light" | "dark")} items={[{ id: "light", label: s.light }, { id: "dark", label: s.dark }]} />
        <p className="text-sm text-ink-muted">{s.darkHint}</p>
      </fieldset>}

      <div data-theme={look.mode} style={preview} className="overflow-hidden rounded-card shadow-card" aria-label={s.preview}>
        <div className="h-16 bg-accent" />
        <div className="flex flex-col gap-3 bg-canvas p-4">
          <p className="text-lg font-extrabold text-ink">{name}</p>
          <div className="flex gap-2">
            <span className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-on-accent">{s.previewDishes}</span>
            <span className="rounded-full bg-surface-muted px-4 py-2 text-sm font-semibold text-ink">{s.previewDrinks}</span>
          </div>
          <p className="text-sm font-extrabold uppercase tracking-wider text-accent-text">{s.previewToday}</p>
        </div>
      </div>
      {theme.accent.toUpperCase() !== color && (
        <p className="text-sm text-ink-muted">{s.darkened}</p>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="default-locale" className="text-sm font-semibold">{s.defaultLocale}</label>
        <select id="default-locale" value={locale} onChange={(e) => setLocale(e.target.value as MenuLocale)} aria-describedby="default-locale-hint" className={fieldClass}>
          {(["fr", "en", "ar"] as const).map((l) => <option key={l} value={l} lang={l}>{LOCALE_NAMES[l]}</option>)}
        </select>
        <p id="default-locale-hint" className="text-sm text-ink-muted">{s.defaultLocaleHint}</p>
      </div>

      <Button size="lg" block loading={pending} disabled={unchanged}
        onClick={() => run(() => updateRestaurant(rid, { accent_color: color, menu_theme: mode, menu_bg: bg, default_locale: locale }), { success: s.saved })}>
        {t.save}
      </Button>
    </div>
  );
}
