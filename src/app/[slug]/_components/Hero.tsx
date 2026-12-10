"use client";
import { IconChevronDown, IconClock, IconPhone, IconPin, IconShare } from "@/components/icons";
import type { Locale } from "@/config/site";
import { openStatus } from "@/lib/hours";
import { tr, type MenuStrings } from "@/lib/i18n";
import type { PublicMenu } from "@/lib/menu-types";
import { cn } from "@/lib/cn";
import { Img } from "./Img";

export function StatusPill({ menu, now, t, onClick }: { menu: PublicMenu; now: Date | null; t: MenuStrings; onClick: () => void }) {
  if (!now) return <span className="inline-block h-9 w-40 rounded-full bg-surface-muted" aria-hidden />;
  const s = openStatus(menu.hours, now, menu.restaurant.timezone);
  if (s.unknown) return null;
  const fmt = (x: string) => x.replace(":", "h");
  const text = s.open
    ? t.closesAt(fmt(s.closesAt!))
    : t.opensAt(fmt(s.next!.opensAt), s.next!.dayOffset === 0 ? t.today : s.next!.dayOffset === 1 ? t.tomorrow : t.days[s.next!.weekday]!);
  return (
    <button type="button" onClick={onClick} className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full bg-surface-muted pe-3.5 ps-3 text-sm whitespace-nowrap" aria-label={`${s.open ? t.openNow : t.closedNow}, ${text}. ${t.seeHours}`}>
      <span aria-hidden className={cn("size-2 rounded-full", s.open ? "bg-positive" : "bg-negative")} />
      <span className={cn("font-semibold", s.open ? "text-positive" : "text-negative")}>{s.open ? t.openNow : t.closedNow}</span>
      <span className="text-ink-muted">{text}</span>
    </button>
  );
}

export function Hero({
  menu, t, locale, setLocale, languages, onShare,
}: {
  menu: PublicMenu; t: MenuStrings; locale: Locale; setLocale: (l: Locale) => void; languages: Locale[]; onShare: () => void;
}) {
  const r = menu.restaurant;
  const subtitle = [r.cuisine, r.city].filter(Boolean).join(" · ");
  return (
    <header className="relative h-[300px] overflow-hidden bg-accent sm:h-[360px] lg:h-[440px] lg:rounded-[28px]">
      {r.cover_path ? (
        <Img path={r.cover_path} sizes="(min-width: 1024px) 1152px, (min-width: 672px) 672px, 100vw" max={1200} eager alt="" className="absolute inset-0 size-full" />
      ) : (
        <div aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(120% 90% at 85% 10%, color-mix(in srgb, var(--accent) 60%, white) 0%, var(--accent) 45%, color-mix(in srgb, var(--accent) 50%, black) 100%)" }} />
      )}
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/0 to-black/80" />

      <div className="absolute inset-x-0 top-0 flex items-center justify-end gap-2 p-3 pt-[max(.75rem,env(safe-area-inset-top))]">
        {languages.length > 1 && (
          <div role="group" aria-label={t.language} dir="ltr" className="flex h-10 items-center rounded-full bg-black/35 p-1 text-xs font-bold text-white backdrop-blur-md">
            {languages.map((l) => (
              <button key={l} type="button" aria-pressed={locale === l} onClick={() => setLocale(l)} lang={l}
                aria-label={{ fr: "Français", en: "English", ar: "العربية" }[l]}
                className={cn("h-8 min-w-10 rounded-full px-2 uppercase transition-colors", l === "ar" ? "text-sm" : "tracking-wide", locale === l ? "bg-white text-[#0e0e10]" : "text-white/85")}>
                {l === "ar" ? "ع" : l}
              </button>
            ))}
          </div>
        )}
        <button type="button" onClick={onShare} aria-label={t.share} className="grid size-10 place-items-center rounded-full bg-black/35 text-white backdrop-blur-md">
          <IconShare size={18} />
        </button>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex items-end gap-3.5 p-4 pb-6 text-white lg:gap-5 lg:p-8">
        <div className="size-16 shrink-0 overflow-hidden rounded-2xl bg-white shadow-raised ring-2 ring-white/90 lg:size-24 lg:rounded-3xl">
          {r.logo_path ? (
            <Img path={r.logo_path} sizes="64px" max={400} eager alt={`Logo ${r.name}`} className="size-full" />
          ) : (
            <span aria-hidden className="grid size-full place-items-center bg-accent text-2xl font-extrabold text-on-accent">{r.name.charAt(0)}</span>
          )}
        </div>
        <div className="min-w-0">
          <h1 className="text-[28px] leading-tight font-extrabold text-balance drop-shadow-sm lg:text-5xl">{r.name}</h1>
          {subtitle && <p className="truncate text-sm font-medium text-white/85 lg:mt-1 lg:text-base">{subtitle}</p>}
        </div>
      </div>
    </header>
  );
}

export function InfoBar({ menu, t, locale, now, branchName, onBranch, onHours, onCall, onMaps }: {
  menu: PublicMenu; t: MenuStrings; locale: Locale; now: Date | null; branchName: string | null; onBranch: () => void; onHours: () => void; onCall: () => void; onMaps: () => void;
}) {
  const r = menu.restaurant;
  const tagline = tr(r, "tagline", locale);
  const mapsHref = r.maps_url ?? (r.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${r.address}, ${r.city}`)}` : null);
  const chip = "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-surface-muted px-3.5 text-sm font-semibold";
  return (
    <section aria-label={r.name} className="relative -mt-4 rounded-t-sheet bg-canvas px-4 pt-5 lg:mt-0 lg:rounded-none lg:px-0 lg:pt-6">
      {tagline && <p className="mb-3 text-[15px] text-ink-muted">{tagline}</p>}
      {branchName && (
        <button type="button" onClick={onBranch} aria-label={`${t.chooseBranch} : ${branchName}`}
          className="mb-3 inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border border-line bg-surface px-4 text-[15px] font-bold shadow-card">
          <IconPin size={17} className="shrink-0 text-accent-text" />
          <span className="truncate">{branchName}</span>
          <IconChevronDown size={16} className="shrink-0 text-ink-muted" />
        </button>
      )}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">
        <StatusPill menu={menu} now={now} t={t} onClick={onHours} />
        {r.phone && <a href={`tel:${r.phone}`} onClick={onCall} className={chip}><IconPhone size={16} /> {t.call}</a>}
        {mapsHref && <a href={mapsHref} target="_blank" rel="noopener noreferrer" onClick={onMaps} className={chip}><IconPin size={16} /> {t.directions}</a>}
        {menu.hours.length > 0 && <button type="button" onClick={onHours} className={chip}><IconClock size={16} /> {t.hours}</button>}
      </div>
    </section>
  );
}
