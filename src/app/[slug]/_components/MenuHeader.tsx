"use client";
import { IconPhone, IconPin, IconShare } from "@/components/icons";
import type { Locale } from "@/config/site";
import { openStatus } from "@/lib/hours";
import { imageSrcSet, imageUrl } from "@/lib/images";
import type { MenuStrings } from "@/lib/i18n";
import type { PublicMenu } from "@/lib/menu-types";
import { tr } from "@/lib/i18n";
import { cn } from "@/lib/cn";

function StatusPill({ menu, now, t }: { menu: PublicMenu; now: Date | null; t: MenuStrings }) {
  if (!now) return <span className="inline-block h-7 w-36" aria-hidden />;
  const s = openStatus(menu.hours, now, menu.restaurant.timezone);
  if (s.unknown) return null;
  const fmt = (x: string) => x.replace(":", "h");
  const text = s.open
    ? `${t.openNow} · ${t.closesAt(fmt(s.closesAt!))}`
    : `${t.closedNow} · ${t.opensAt(fmt(s.next!.opensAt), s.next!.dayOffset === 0 ? t.today : s.next!.dayOffset === 1 ? t.tomorrow : t.days[s.next!.weekday]!)}`;
  return (
    <span className={cn("inline-flex min-h-7 items-center gap-1.5 rounded-full px-2.5 text-sm font-semibold", s.open ? "bg-success-soft text-success" : "bg-surface-muted text-ink-muted")}>
      <span aria-hidden className={cn("size-2 rounded-full", s.open ? "bg-success" : "bg-ink-subtle")} />
      {text}
    </span>
  );
}

export function MenuHeader({
  menu, t, locale, setLocale, hasEnglish, now, onShare, onCall, onMaps,
}: {
  menu: PublicMenu; t: MenuStrings; locale: Locale; setLocale: (l: Locale) => void; hasEnglish: boolean;
  now: Date | null; onShare: () => void; onCall: () => void; onMaps: () => void;
}) {
  const r = menu.restaurant;
  const tagline = tr(r, "tagline", locale);
  const mapsHref = r.maps_url ?? (r.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${r.address}, ${r.city}`)}` : null);
  return (
    <header>
      <div className="relative h-44 overflow-hidden bg-accent sm:h-56">
        {r.cover_path ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl(r.cover_path, 800)}
            srcSet={imageSrcSet(r.cover_path)}
            sizes="(min-width: 640px) 640px, 100vw"
            alt=""
            fetchPriority="high"
            className="size-full object-cover"
          />
        ) : (
          <div
            aria-hidden
            className="size-full"
            style={{
              backgroundImage:
                "radial-gradient(circle at 20% 20%, rgb(255 255 255 / .18) 0 2px, transparent 3px), radial-gradient(circle at 70% 60%, rgb(255 255 255 / .12) 0 2px, transparent 3px), linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 55%, black))",
              backgroundSize: "28px 28px, 36px 36px, 100% 100%",
            }}
          />
        )}
        <div className="absolute inset-x-0 top-0 flex justify-end gap-2 p-3">
          {hasEnglish && (
            <div role="group" aria-label={t.language} className="flex rounded-full bg-black/45 p-0.5 text-sm font-bold text-white backdrop-blur">
              {(["fr", "en"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={locale === l}
                  onClick={() => setLocale(l)}
                  className={cn("min-h-10 min-w-11 rounded-full px-2 uppercase", locale === l && "bg-white text-ink")}
                >
                  {l}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={onShare}
            aria-label={t.share}
            className="grid size-11 place-items-center rounded-full bg-black/45 text-white backdrop-blur"
          >
            <IconShare />
          </button>
        </div>
      </div>

      <div className="relative px-4">
        <div className="-mt-10 mb-3 size-20 overflow-hidden rounded-2xl border-4 border-canvas bg-surface shadow-raised">
          {r.logo_path ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl(r.logo_path, 400)} alt={`Logo ${r.name}`} width={80} height={80} className="size-full object-cover" />
          ) : (
            <span aria-hidden className="grid size-full place-items-center bg-accent text-3xl font-extrabold text-on-accent">
              {r.name.charAt(0)}
            </span>
          )}
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-balance">{r.name}</h1>
        {tagline && <p className="mt-1 text-base text-ink-muted">{tagline}</p>}
        <div className="mt-3"><StatusPill menu={menu} now={now} t={t} /></div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          {r.phone && (
            <a href={`tel:${r.phone}`} onClick={onCall} className="flex min-h-12 items-center justify-center gap-2 rounded-md border border-line-strong bg-surface font-semibold">
              <IconPhone size={18} /> {t.call}
            </a>
          )}
          {mapsHref && (
            <a href={mapsHref} target="_blank" rel="noopener noreferrer" onClick={onMaps} className={cn("flex min-h-12 items-center justify-center gap-2 rounded-md border border-line-strong bg-surface font-semibold", !r.phone && "col-span-2")}>
              <IconPin size={18} /> {t.directions}
            </a>
          )}
        </div>
        {r.address && <p className="mt-2 text-sm text-ink-muted">{r.address}{r.city ? `, ${r.city}` : ""}</p>}
      </div>
    </header>
  );
}
