"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const TABS = [
  ["", "Aperçu"], ["/menu", "Menu"], ["/menu-du-jour", "Menu du jour"], ["/apparence", "Apparence"],
  ["/infos", "Infos et horaires"], ["/qr", "QR codes"], ["/abonnement", "Abonnement"], ["/parametres", "Paramètres"],
] as const;

export function RestaurantTabs({ base }: { base: string }) {
  const path = usePathname();
  return (
    <nav aria-label="Sections du restaurant" className="no-scrollbar -mb-px flex gap-6 overflow-x-auto">
      {TABS.map(([href, label]) => {
        const on = href === "" ? path === base : path.startsWith(base + href) && !(href === "/menu" && path.startsWith(`${base}/menu-du-jour`));
        return (
          <Link key={href} href={base + href} aria-current={on ? "page" : undefined}
            className={cn("shrink-0 border-b-2 py-3 text-sm font-medium transition-colors", on ? "border-ink text-ink" : "border-transparent text-ink-muted hover:text-ink")}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
