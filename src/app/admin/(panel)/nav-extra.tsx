"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { ALL } from "./nav";

/** Compact nav for phones (top of the page). */
export function AdminNavMobile() {
  const path = usePathname();
  const t = useT().admin;
  return (
    <nav aria-label={t.title} className="no-scrollbar flex gap-1 overflow-x-auto">
      {ALL.map(({ href, label, match }) => (
        <Link key={href} href={href} aria-current={match(path) ? "page" : undefined}
          className={cn("shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium", match(path) ? "bg-white/10 text-white" : "text-white/65")}>{t.nav[label]}</Link>
      ))}
    </nav>
  );
}

export function Breadcrumb() {
  const path = usePathname();
  const t = useT().admin;
  const sheet = path.startsWith("/admin/restaurants/") && !path.endsWith("/nouveau");
  const item = ALL.find((i) => i.match(path));
  const current = item ? t.nav[item.label] : t.title;
  return (
    <p className="truncate text-sm">
      <span className="text-ink-muted">Tablimo</span>
      <span className="mx-2 text-ink-subtle">/</span>
      {sheet ? <><Link href="/admin" className="text-ink-muted hover:text-ink">{t.nav.restaurants}</Link><span className="mx-2 text-ink-subtle">/</span><span className="font-semibold">{t.nav.restaurantSheet}</span></> : <span className="font-semibold">{current}</span>}
    </p>
  );
}
