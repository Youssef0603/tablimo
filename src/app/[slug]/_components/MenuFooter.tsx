import { site } from "@/config/site";
import { formatCIPhone } from "@/lib/format";
import { weeklySchedule } from "@/lib/hours";
import type { MenuStrings } from "@/lib/i18n";
import type { PublicMenu } from "@/lib/menu-types";
import { cn } from "@/lib/cn";

export function MenuFooter({ menu, t, todayWeekday }: { menu: PublicMenu; t: MenuStrings; todayWeekday: number | null }) {
  const r = menu.restaurant;
  const schedule = weeklySchedule(menu.hours);
  return (
    <footer className="mt-10 flex flex-col gap-6 border-t border-line px-4 pt-8 pb-32">
      {menu.hours.length > 0 && (
        <section aria-labelledby="hours-title">
          <h2 id="hours-title" className="mb-2 text-base font-bold">{t.hours}</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
            {schedule.map((d) => (
              <div key={d.weekday} className={cn("contents", todayWeekday === d.weekday ? "font-bold text-ink" : "text-ink-muted")}>
                <dt className="capitalize">{t.days[d.weekday]}</dt>
                <dd>{d.ranges.length ? d.ranges.join(", ") : t.closed}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {(menu.branches?.length ?? 0) > 1 && (
        <section aria-labelledby="branches-title">
          <h2 id="branches-title" className="mb-2 text-base font-bold">{t.branches}</h2>
          <ul className="flex flex-col gap-2 text-sm text-ink-muted">
            {menu.branches!.map((b) => (
              <li key={b.name}><span className="font-semibold text-ink">{b.name}</span>{b.address && ` · ${b.address}`}{b.phone && <> · <a className="underline" href={`tel:${b.phone}`}>{formatCIPhone(b.phone)}</a></>}</li>
            ))}
          </ul>
        </section>
      )}
      <div className="text-sm text-ink-muted">
        <p className="font-semibold text-ink">{r.name}</p>
        {r.address && <p>{r.address}, {r.city}</p>}
        {r.phone && <p><a className="underline underline-offset-2" href={`tel:${r.phone}`}>{formatCIPhone(r.phone)}</a></p>}
      </div>
      {r.show_branding && (
        <p className="text-center text-sm text-ink-muted">
          {t.poweredBy}{" "}
          <a href={`${site.url}/?ref=${encodeURIComponent(r.slug)}`} className="font-bold text-ink underline-offset-2 hover:underline">{site.name}</a>
          {" · "}
          <a href={`${site.url}/?ref=${encodeURIComponent(r.slug)}`} className="underline underline-offset-2">{t.createYours}</a>
        </p>
      )}
    </footer>
  );
}
