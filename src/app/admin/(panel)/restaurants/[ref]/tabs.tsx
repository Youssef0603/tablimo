"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";

const TABS = [
  ["", "overview"], ["/menu", "menu"], ["/menu-du-jour", "specials"], ["/apparence", "appearance"],
  ["/infos", "info"], ["/etablissements", "branches"], ["/qr", "qr"], ["/abonnement", "billing"], ["/parametres", "settings"],
] as const;

export function RestaurantTabs({ base }: { base: string }) {
  const path = usePathname();
  const t = useT().admin.sheet;
  return (
    <nav aria-label={t.tabsLabel} className="no-scrollbar -mb-px flex gap-6 overflow-x-auto">
      {TABS.map(([href, label]) => {
        const on = href === "" ? path === base : path.startsWith(base + href) && !(href === "/menu" && path.startsWith(`${base}/menu-du-jour`));
        return (
          <Link key={href} href={base + href} aria-current={on ? "page" : undefined}
            className={cn("shrink-0 border-b-2 py-3 text-sm font-medium transition-colors", on ? "border-ink text-ink" : "border-transparent text-ink-muted hover:text-ink")}>
            {t.tabs[label]}
          </Link>
        );
      })}
    </nav>
  );
}
