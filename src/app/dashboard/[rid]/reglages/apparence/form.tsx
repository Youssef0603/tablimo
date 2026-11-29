"use client";
import { useState, type CSSProperties } from "react";
import { PhotoPicker } from "@/components/dashboard/PhotoPicker";
import { useAction } from "@/components/dashboard/use-action";
import { Button, Card, Tabs } from "@/components/ui";
import { accentTheme } from "@/lib/color";
import { cn } from "@/lib/cn";
import { updateRestaurant } from "@/server/actions/restaurant";

const PRESETS = ["#D35400", "#C0392B", "#B03A5B", "#7D3C98", "#1F4E8C", "#0E7C86", "#1F6F50", "#5D7A1F", "#B7950B", "#6B4226", "#2C3E50", "#1C1A17"];

export function AppearanceForm({ rid, logo, cover, accent, name, theme: initialTheme }: { rid: string; logo: string | null; cover: string | null; accent: string; name: string; theme: "light" | "dark" }) {
  const { run, pending } = useAction();
  const [color, setColor] = useState(accent.toUpperCase());
  const [mode, setMode] = useState(initialTheme);
  const theme = accentTheme(color, mode);
  const preview = { "--accent": theme.accent, "--on-accent": theme.onAccent, "--accent-text": theme.accentText, "--accent-soft": theme.accentSoft } as CSSProperties;

  return (
    <div className="flex flex-col gap-6 pb-8">
      <Card className="flex flex-col gap-5 p-4">
        <PhotoPicker restaurantId={rid} kind="logo" value={logo} aspect={1} round label="Logo" onChange={(p) => run(() => updateRestaurant(rid, { logo_path: p }), { success: "Logo enregistré" }).then(() => {})} />
        <PhotoPicker restaurantId={rid} kind="cover" value={cover} aspect={16 / 9} label="Photo de couverture" onChange={(p) => run(() => updateRestaurant(rid, { cover_path: p }), { success: "Couverture enregistrée" }).then(() => {})} />
      </Card>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-semibold">Couleur principale</legend>
        <div className="grid grid-cols-6 gap-2">
          {PRESETS.map((c) => (
            <button key={c} type="button" aria-label={`Couleur ${c}`} aria-pressed={color === c} onClick={() => setColor(c)}
              className={cn("aspect-square rounded-full border-2", color === c ? "border-ink ring-2 ring-ink ring-offset-2" : "border-transparent")} style={{ background: c }} />
          ))}
        </div>
        <label className="flex min-h-12 items-center gap-3 text-sm font-semibold">
          <input type="color" value={color} onChange={(e) => setColor(e.target.value.toUpperCase())} className="size-11 cursor-pointer rounded-md border border-line-strong bg-surface" />
          Autre couleur ({color})
        </label>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold">Style du menu</legend>
        <Tabs label="Style du menu" value={mode} onChange={(v) => setMode(v as "light" | "dark")} items={[{ id: "light", label: "☀️ Clair" }, { id: "dark", label: "🌙 Sombre" }]} />
        <p className="text-sm text-ink-muted">Le style sombre est idéal pour les lounges, bars et restaurants le soir.</p>
      </fieldset>

      <div data-theme={mode} style={preview} className="overflow-hidden rounded-card shadow-card" aria-label="Aperçu">
        <div className="h-16 bg-accent" />
        <div className="flex flex-col gap-3 bg-canvas p-4">
          <p className="text-lg font-extrabold text-ink">{name}</p>
          <div className="flex gap-2">
            <span className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-on-accent">Plats</span>
            <span className="rounded-full bg-surface-muted px-4 py-2 text-sm font-semibold text-ink">Boissons</span>
          </div>
          <p className="text-sm font-extrabold uppercase tracking-wider text-accent-text">Menu du jour</p>
        </div>
      </div>
      {theme.accent.toUpperCase() !== color && (
        <p className="text-sm text-ink-muted">Cette couleur est légèrement assombrie sur les boutons pour rester lisible.</p>
      )}

      <Button size="lg" block loading={pending} disabled={color === accent.toUpperCase() && mode === initialTheme} onClick={() => run(() => updateRestaurant(rid, { accent_color: color, menu_theme: mode }), { success: "Apparence enregistrée" })}>
        Enregistrer
      </Button>
    </div>
  );
}
