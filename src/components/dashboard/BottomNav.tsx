"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconChart, IconHome, IconList, IconSettings } from "@/components/icons";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";

/** Floating pill tab bar (thumb-friendly). */
export function BottomNav({ rid }: { rid: string }) {
  const path = usePathname();
  const t = useT();
  const base = `/dashboard/${rid}`;
  const items = [
    { href: base, label: t.nav.home, icon: IconHome, match: (p: string) => p === base || ["/prix", "/disponibilite", "/menu-du-jour"].some((s) => p.startsWith(base + s)) },
    { href: `${base}/menu`, label: t.nav.menu, icon: IconList, match: (p: string) => p.startsWith(`${base}/menu`) && !p.startsWith(`${base}/menu-du-jour`) },
    { href: `${base}/stats`, label: t.nav.stats, icon: IconChart, match: (p: string) => p.startsWith(`${base}/stats`) },
    { href: `${base}/reglages`, label: t.nav.settings, icon: IconSettings, match: (p: string) => p.startsWith(`${base}/reglages`) || p.startsWith(`${base}/qr`) || p.startsWith(`${base}/equipe`) },
  ];
  return (
    <nav aria-label={t.nav.main} className="fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">
      <ul className="mx-auto grid max-w-md grid-cols-4 rounded-full bg-surface/95 p-1.5 shadow-raised backdrop-blur-xl">
        {items.map(({ href, label, icon: Icon, match }) => {
          const active = match(path);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn("flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-semibold transition-colors", active ? "bg-ink text-canvas" : "text-ink-muted")}
              >
                <Icon size={21} strokeWidth={active ? 2.4 : 2} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
