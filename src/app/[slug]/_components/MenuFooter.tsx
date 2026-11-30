"use client";
import { IconPhone, IconPin } from "@/components/icons";
import { Sheet } from "@/components/ui";
import { site } from "@/config/site";
import { formatCIPhone } from "@/lib/format";
import { weeklySchedule } from "@/lib/hours";
import type { MenuStrings } from "@/lib/i18n";
import type { PublicMenu } from "@/lib/menu-types";
import { cn } from "@/lib/cn";
import { LogoMark } from "@/components/brand/Logo";

function Schedule({ menu, t, todayWeekday }: { menu: PublicMenu; t: MenuStrings; todayWeekday: number | null }) {
  return (
    <dl className="divide-y divide-line">
      {weeklySchedule(menu.hours).map((d) => (
        <div key={d.weekday} className={cn("flex justify-between py-3 text-[15px]", todayWeekday === d.weekday ? "font-bold" : "text-ink-muted")}>
          <dt className="capitalize">{t.days[d.weekday]}</dt>
          <dd className="tabular-nums">{d.ranges.length ? d.ranges.join(", ") : t.closed}</dd>
        </div>
      ))}
    </dl>
  );
}

export function HoursSheet({ open, onClose, menu, t, todayWeekday }: { open: boolean; onClose: () => void; menu: PublicMenu; t: MenuStrings; todayWeekday: number | null }) {
  return (
    <Sheet open={open} onClose={onClose} title={t.hours} closeLabel={t.close}>
      <Schedule menu={menu} t={t} todayWeekday={todayWeekday} />
    </Sheet>
  );
}

export function MenuFooter({ menu, t }: { menu: PublicMenu; t: MenuStrings }) {
  const r = menu.restaurant;
  const mapsHref = r.maps_url ?? (r.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${r.address}, ${r.city}`)}` : null);
  const branches = (menu.branches?.length ?? 0) > 1 ? menu.branches! : [];
  return (
    <footer className="mt-8 bg-surface-muted px-4 pt-8 pb-32 lg:mt-12 lg:px-6 lg:pt-12">
      <div className="mx-auto flex max-w-2xl flex-col gap-6 lg:max-w-6xl">
      <div className="flex flex-col gap-3">
        <p className="text-lg font-extrabold">{r.name}</p>
        {r.address && (
          <a href={mapsHref ?? undefined} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 text-[15px] text-ink-muted">
            <IconPin size={18} className="mt-0.5 shrink-0" /> <span>{r.address}, {r.city}</span>
          </a>
        )}
        {r.phone && (
          <a href={`tel:${r.phone}`} className="flex items-center gap-2 text-[15px] text-ink-muted">
            <IconPhone size={18} className="shrink-0" /> {formatCIPhone(r.phone)}
          </a>
        )}
      </div>
      {branches.length > 0 && (
        <section aria-labelledby="branches-title">
          <h2 id="branches-title" className="mb-2 text-base font-bold">{t.branches}</h2>
          <ul className="flex flex-col gap-2 text-[15px] text-ink-muted">
            {branches.map((b) => (
              <li key={b.name}><span className="font-semibold text-ink">{b.name}</span>{b.address && ` · ${b.address}`}</li>
            ))}
          </ul>
        </section>
      )}
      {r.show_branding && (
        <a href={`${site.url}/?ref=${encodeURIComponent(r.slug)}`} className="mx-auto flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm text-ink-muted shadow-card">
          {t.poweredBy} <LogoMark size={16} className="inline-block align-[-3px]" /> <span className="font-extrabold text-ink">{site.name}</span> · <span className="font-semibold text-accent-text">{t.createYours}</span>
        </a>
      )}
      </div>
    </footer>
  );
}
