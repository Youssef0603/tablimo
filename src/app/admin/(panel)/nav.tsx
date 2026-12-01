"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import { IconCard, IconClock, IconPlus, IconStore } from "@/components/icons";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";

type Icon = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;
type Label = "restaurants" | "newRestaurant" | "plans" | "journal";
type Item = { href: string; label: Label; icon: Icon; match: (p: string) => boolean };
const SECTIONS: { title: "manage" | "platform"; items: Item[] }[] = [
  { title: "manage", items: [
    { href: "/admin", label: "restaurants", icon: IconStore, match: (p) => p === "/admin" || (p.startsWith("/admin/restaurants/") && !p.endsWith("/nouveau")) },
    { href: "/admin/restaurants/nouveau", label: "newRestaurant", icon: IconPlus, match: (p) => p.endsWith("/restaurants/nouveau") },
  ] },
  { title: "platform", items: [
    { href: "/admin/formules", label: "plans", icon: IconCard, match: (p) => p.startsWith("/admin/formules") },
    { href: "/admin/journal", label: "journal", icon: IconClock, match: (p) => p.startsWith("/admin/journal") },
  ] },
];
export const ALL = SECTIONS.flatMap((s) => s.items);

export function AdminNav() {
  const path = usePathname();
  const t = useT().admin;
  return (
    <nav aria-label={t.title} className="flex flex-col gap-6">
      {SECTIONS.map((s) => (
        <div key={s.title}>
          <p className="mb-2 px-3 text-[11px] font-semibold tracking-[0.1em] text-white/40 uppercase">{t.nav[s.title]}</p>
          <ul className="flex flex-col gap-0.5">
            {s.items.map(({ href, label, icon: Icon, match }) => {
              const on = match(path);
              return (
                <li key={href} className="relative">
                  {on && <span aria-hidden className="absolute inset-y-1.5 -start-4 w-[3px] rounded-e bg-brand" />}
                  <Link href={href} aria-current={on ? "page" : undefined}
                    className={cn("flex h-10 items-center gap-3 rounded-lg border px-3 text-sm font-medium transition-colors",
                      on ? "border-white/10 bg-white/[0.07] text-white" : "border-transparent text-white/70 hover:bg-white/5 hover:text-white")}>
                    <Icon size={18} className={on ? "text-brand" : undefined} /> {t.nav[label]}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

