"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconChart, IconHome, IconList, IconSettings } from "@/components/icons";
import { cn } from "@/lib/cn";

export function BottomNav({ rid }: { rid: string }) {
  const path = usePathname();
  const base = `/dashboard/${rid}`;
  const items = [
    { href: base, label: "Accueil", icon: IconHome, match: (p: string) => p === base || ["/prix", "/disponibilite", "/menu-du-jour"].some((s) => p.startsWith(base + s)) },
    { href: `${base}/menu`, label: "Menu", icon: IconList, match: (p: string) => p.startsWith(`${base}/menu`) && !p.startsWith(`${base}/menu-du-jour`) },
    { href: `${base}/stats`, label: "Stats", icon: IconChart, match: (p: string) => p.startsWith(`${base}/stats`) },
    { href: `${base}/reglages`, label: "Réglages", icon: IconSettings, match: (p: string) => p.startsWith(`${base}/reglages`) },
  ];
  return (
    <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {items.map(({ href, label, icon: Icon, match }) => {
          const active = match(path);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn("flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold", active ? "text-accent-text" : "text-ink-muted")}
              >
                <Icon size={22} strokeWidth={active ? 2.4 : 2} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
