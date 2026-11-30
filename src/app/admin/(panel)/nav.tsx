"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import { IconList, IconPlus, IconSettings, IconClock } from "@/components/icons";
import { cn } from "@/lib/cn";

type Icon = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;
const ITEMS: { href: string; label: string; icon: Icon; match: (p: string) => boolean }[] = [
  { href: "/admin", label: "Restaurants", icon: IconList, match: (p) => p === "/admin" || (p.startsWith("/admin/restaurants/") && !p.endsWith("/nouveau")) },
  { href: "/admin/restaurants/nouveau", label: "Nouveau restaurant", icon: IconPlus, match: (p) => p.endsWith("/nouveau") },
  { href: "/admin/formules", label: "Formules", icon: IconSettings, match: (p) => p.startsWith("/admin/formules") },
  { href: "/admin/journal", label: "Journal", icon: IconClock, match: (p) => p.startsWith("/admin/journal") },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Administration" className="no-scrollbar flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
      {ITEMS.map(({ href, label, icon: Icon, match }) => {
        const on = match(path);
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined}
            className={cn("flex min-h-10 shrink-0 items-center gap-3 rounded-lg px-3 text-sm font-semibold transition-colors",
              on ? "bg-white/12 text-white" : "text-white/65 hover:bg-white/8 hover:text-white")}>
            <Icon size={18} /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
