"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import { IconBan, IconChart, IconHome, IconList, IconQr, IconSettings, IconStar, IconTag } from "@/components/icons";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";

type Icon = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;

/** Desktop sidebar of the owner dashboard (phones use the bottom bar). */
export function OwnerSidebar({ base }: { base: string }) {
  const path = usePathname();
  const t = useT();
  const h = t.menuEditor.home;
  const items: { href: string; label: string; icon: Icon; on: boolean }[] = [
    { href: base, label: t.nav.home, icon: IconHome, on: path === base },
    { href: `${base}/menu`, label: t.nav.menu, icon: IconList, on: path.startsWith(`${base}/menu`) && !path.startsWith(`${base}/menu-du-jour`) },
    { href: `${base}/menu-du-jour`, label: h.specials, icon: IconStar, on: path.startsWith(`${base}/menu-du-jour`) },
    { href: `${base}/prix`, label: h.changePrice, icon: IconTag, on: path.startsWith(`${base}/prix`) },
    { href: `${base}/disponibilite`, label: h.soldOut, icon: IconBan, on: path.startsWith(`${base}/disponibilite`) },
    { href: `${base}/stats`, label: t.nav.stats, icon: IconChart, on: path.startsWith(`${base}/stats`) },
    { href: `${base}/qr`, label: h.qr, icon: IconQr, on: path.startsWith(`${base}/qr`) },
    { href: `${base}/reglages`, label: t.nav.settings, icon: IconSettings, on: path.startsWith(`${base}/reglages`) },
  ];
  return (
    <nav aria-label={t.nav.main}>
      <ul className="flex flex-col gap-0.5">
        {items.map(({ href, label, icon: Icon, on }) => (
          <li key={href} className="relative">
            {on && <span aria-hidden className="absolute inset-y-1.5 -start-4 w-[3px] rounded-e bg-accent" />}
            <Link href={href} aria-current={on ? "page" : undefined}
              className={cn("flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                on ? "bg-surface-muted text-ink" : "text-ink-muted hover:bg-surface-muted hover:text-ink")}>
              <Icon size={18} className={on ? "text-accent-text" : undefined} /> {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
