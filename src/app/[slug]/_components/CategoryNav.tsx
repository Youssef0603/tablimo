"use client";
import { useEffect, useRef } from "react";
import { IconSearch, IconX } from "@/components/icons";
import type { MenuStrings } from "@/lib/i18n";
import { cn } from "@/lib/cn";

export function CategoryNav({
  items, active, onSelect, t, searching, setSearching, query, setQuery, className,
}: {
  items: { id: string; anchor: string; label: string }[];
  active: string | null;
  onSelect: (id: string) => void;
  t: MenuStrings;
  searching: boolean;
  setSearching: (v: boolean) => void;
  query: string;
  setQuery: (q: string) => void;
  className?: string;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const box = scroller.current;
    const el = box?.querySelector<HTMLElement>(`[data-cat="${active}"]`);
    if (!el || !box) return;
    // Works in both LTR and RTL: scroll the chip into view horizontally, never the page.
    const b = box.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (r.left < b.left + 8 || r.right > b.right - 8) box.scrollBy({ left: r.left - b.left - 8, behavior: "smooth" });
  }, [active]);

  useEffect(() => { if (searching) input.current?.focus(); }, [searching]);

  return (
    <nav aria-label={t.categories} className={cn("sticky top-0 z-20 bg-canvas/90 backdrop-blur-xl", className)}>
      {searching ? (
        <div className="flex items-center gap-2 px-4 py-2.5 lg:px-0">
          <label className="flex h-11 flex-1 items-center gap-2 rounded-full border border-transparent bg-surface-muted px-4 focus-within:border-accent-text">
            <IconSearch size={18} className="shrink-0 text-ink-muted" />
            <span className="sr-only">{t.search}</span>
            <input
              ref={input}
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.search}
              className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink-subtle"
            />
          </label>
          <button type="button" onClick={() => { setSearching(false); setQuery(""); }} aria-label={t.searchClose}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-muted">
            <IconX size={18} />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-1 py-2.5 ps-4">
          <button type="button" onClick={() => setSearching(true)} aria-label={t.search}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-muted">
            <IconSearch size={18} />
          </button>
          <div ref={scroller} className="no-scrollbar flex flex-1 gap-1.5 overflow-x-auto pe-4 ps-1">
            {items.map((c) => (
              <a
                key={c.id}
                href={`#${c.anchor}`}
                data-cat={c.id}
                aria-current={active === c.id ? "true" : undefined}
                onClick={(e) => { e.preventDefault(); onSelect(c.id); }}
                className={cn(
                  "flex h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors",
                  active === c.id ? "bg-accent text-on-accent" : "text-ink-muted hover:text-ink",
                )}
              >
                {c.label}
              </a>
            ))}
          </div>
        </div>
      )}
      <div aria-hidden className="h-px bg-line" />
    </nav>
  );
}
