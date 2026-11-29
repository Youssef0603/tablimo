"use client";
import { useEffect, useRef } from "react";
import { IconSearch, IconX } from "@/components/icons";
import type { MenuStrings } from "@/lib/i18n";
import { cn } from "@/lib/cn";

export function CategoryNav({
  items, active, onSelect, t, searching, setSearching, query, setQuery, className,
}: {
  className?: string;
  items: { id: string; label: string }[];
  active: string | null;
  onSelect: (id: string) => void;
  t: MenuStrings;
  searching: boolean;
  setSearching: (v: boolean) => void;
  query: string;
  setQuery: (q: string) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  // Keep the active chip visible without scrolling the page vertically.
  useEffect(() => {
    const el = scroller.current?.querySelector<HTMLElement>(`[data-cat="${active}"]`);
    const box = scroller.current;
    if (!el || !box) return;
    const left = el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2;
    box.scrollTo({ left, behavior: "smooth" });
  }, [active]);

  useEffect(() => { if (searching) input.current?.focus(); }, [searching]);

  return (
    <nav aria-label={t.categories} className={cn(className, "sticky top-0 z-20 border-b border-line bg-canvas/95 backdrop-blur supports-[backdrop-filter]:bg-canvas/85")}>
      {searching ? (
        <div className="flex items-center gap-2 px-3 py-2">
          <label className="flex min-h-11 flex-1 items-center gap-2 rounded-full border border-line-strong bg-surface px-3.5 focus-within:border-accent-text">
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
          <button
            type="button"
            onClick={() => { setSearching(false); setQuery(""); }}
            aria-label={t.searchClose}
            className="grid size-11 shrink-0 place-items-center rounded-full text-ink hover:bg-surface-muted"
          >
            <IconX />
          </button>
        </div>
      ) : (
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => setSearching(true)}
            aria-label={t.search}
            className="ml-2 grid size-11 shrink-0 place-items-center rounded-full text-ink hover:bg-surface-muted"
          >
            <IconSearch />
          </button>
          <div ref={scroller} className="no-scrollbar flex flex-1 gap-1.5 overflow-x-auto py-2 pr-4 pl-1">
            {items.map((c) => (
              <a
                key={c.id}
                href={`#c-${c.id}`}
                data-cat={c.id}
                aria-current={active === c.id ? "true" : undefined}
                onClick={(e) => { e.preventDefault(); onSelect(c.id); }}
                className={cn(
                  "flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors",
                  active === c.id ? "bg-accent text-on-accent" : "bg-surface text-ink border border-line",
                )}
              >
                {c.label}
              </a>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
}
