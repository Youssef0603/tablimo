"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { ALL } from "./nav";

/** Compact nav for phones (top of the page). */
export function AdminNavMobile() {
  const path = usePathname();
  return (
    <nav aria-label="Administration" className="no-scrollbar flex gap-1 overflow-x-auto">
      {ALL.map(({ href, label, match }) => (
        <Link key={href} href={href} aria-current={match(path) ? "page" : undefined}
          className={cn("shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium", match(path) ? "bg-white/10 text-white" : "text-white/65")}>{label}</Link>
      ))}
    </nav>
  );
}

export function Breadcrumb() {
  const path = usePathname();
  const current = path.startsWith("/admin/restaurants/") && !path.endsWith("/nouveau")
    ? "Fiche restaurant"
    : ALL.find((i) => i.match(path))?.label ?? "Administration";
  return (
    <p className="truncate text-sm">
      <span className="text-ink-muted">Tablimo</span>
      <span className="mx-2 text-ink-subtle">/</span>
      {current === "Fiche restaurant" ? <><Link href="/admin" className="text-ink-muted hover:text-ink">Restaurants</Link><span className="mx-2 text-ink-subtle">/</span><span className="font-semibold">Fiche</span></> : <span className="font-semibold">{current}</span>}
    </p>
  );
}
