"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/config/site";

type Metric = "menu_view" | "dish_view" | "whatsapp_tap" | "share" | "call_tap" | "maps_tap";

function safeGet(store: "local" | "session", key: string): string | null {
  try { return (store === "local" ? localStorage : sessionStorage).getItem(key); } catch { return null; }
}
function safeSet(store: "local" | "session", key: string, value: string) {
  try { (store === "local" ? localStorage : sessionStorage).setItem(key, value); } catch {}
}

/** Table label from ?t=12, remembered for the session. */
export function useTableLabel(restaurantId: string): string | null {
  const [table, setTable] = useState<string | null>(null);
  useEffect(() => {
    const key = `tablimo:t:${restaurantId}`;
    const fromUrl = new URLSearchParams(window.location.search).get("t");
    const valid = fromUrl && /^[A-Za-z0-9_-]{1,24}$/.test(fromUrl) ? fromUrl : null;
    if (valid) safeSet("session", key, valid);
    setTable(valid ?? safeGet("session", key));
  }, [restaurantId]);
  return table;
}

/**
 * The location the diner is at: ?b=slug from the table's QR code, else their last choice, else the main one.
 * The choice is remembered on the phone so a reload or a shared link keeps it.
 */
export function useBranch(restaurantId: string, slugs: string[]): [string | null, (slug: string) => void, boolean] {
  const [branch, setBranch] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const key = slugs.join(",");
  useEffect(() => {
    if (!slugs.length) return;
    const storeKey = `tablimo:b:${restaurantId}`;
    const fromUrl = new URLSearchParams(window.location.search).get("b")?.toLowerCase() ?? null;
    if (fromUrl && slugs.includes(fromUrl)) { safeSet("local", storeKey, fromUrl); setBranch(fromUrl); setReady(true); return; }
    const saved = safeGet("local", storeKey);
    setBranch(saved && slugs.includes(saved) ? saved : null);
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurantId, key]);
  const choose = useCallback((slug: string) => {
    setBranch(slug);
    safeSet("local", `tablimo:b:${restaurantId}`, slug);
    // Keep the address bar honest, so a shared link opens the same location.
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("b", slug);
      window.history.replaceState(null, "", url);
    } catch {}
  }, [restaurantId]);
  return [branch, choose, ready];
}

/** Lightweight analytics via sendBeacon; menu views counted once per session. */
export function useTracker(restaurantId: string, table: string | null, enabled = true, branch: string | null = null) {
  const tableRef = useRef(table);
  tableRef.current = table;
  const branchRef = useRef(branch);
  branchRef.current = branch;
  const track = useCallback((m: Metric, dishId?: string) => {
    if (!enabled) return; // admin/owner preview: never counted in the stats
    const payload = JSON.stringify({ r: restaurantId, m, d: dishId, t: tableRef.current ?? undefined, b: branchRef.current ?? undefined });
    try {
      if (!navigator.sendBeacon?.("/api/track", new Blob([payload], { type: "application/json" }))) {
        void fetch("/api/track", { method: "POST", body: payload, keepalive: true });
      }
    } catch {}
  }, [restaurantId, enabled]);

  useEffect(() => {
    // Wait for the table label (if any) before counting the view.
    if (!enabled) return;
    const id = setTimeout(() => {
      const key = `tablimo:viewed:${restaurantId}`;
      if (safeGet("session", key)) return;
      safeSet("session", key, "1");
      track("menu_view");
    }, 300);
    return () => clearTimeout(id);
  }, [restaurantId, track, enabled]);
  return track;
}

/**
 * Menu language: restaurant default, or the diner's last choice if this menu has it.
 * Arabic switches the whole page to right-to-left.
 */
export function useLocale(defaultLocale: Locale, available: Locale[]): [Locale, (l: Locale) => void] {
  const [locale, setLocale] = useState<Locale>(available.includes(defaultLocale) ? defaultLocale : "fr");
  const key = available.join(",");
  useEffect(() => {
    // ?lang=ar in a shared link wins, then the diner's last choice.
    const fromUrl = new URLSearchParams(window.location.search).get("lang") as Locale | null;
    const saved = safeGet("local", "tablimo:locale") as Locale | null;
    if (fromUrl && available.includes(fromUrl)) { setLocale(fromUrl); safeSet("local", "tablimo:locale", fromUrl); }
    else if (saved && available.includes(saved)) setLocale(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);
  const set = useCallback((l: Locale) => { setLocale(l); safeSet("local", "tablimo:locale", l); }, []);
  return [locale, set];
}

export function useNow(intervalMs = 60_000): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function useOnline(): boolean {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);
  return online;
}

export interface SelectionItem { key: string; dishId: string; variantId: string | null; qty: number; }

/** "Ma sélection" — kept per restaurant in localStorage so a reload doesn't lose it. */
export function useSelection(restaurantId: string) {
  const storageKey = `tablimo:sel:${restaurantId}`;
  const [items, setItems] = useState<SelectionItem[]>([]);
  const loaded = useRef(false);
  useEffect(() => {
    try {
      const raw = safeGet("local", storageKey);
      if (raw) setItems(JSON.parse(raw) as SelectionItem[]);
    } catch {}
    loaded.current = true;
  }, [storageKey]);
  useEffect(() => { if (loaded.current) safeSet("local", storageKey, JSON.stringify(items)); }, [items, storageKey]);

  const add = useCallback((dishId: string, variantId: string | null, qty: number) => {
    const key = `${dishId}:${variantId ?? ""}`;
    setItems((xs) => {
      const found = xs.find((x) => x.key === key);
      return found ? xs.map((x) => (x.key === key ? { ...x, qty: Math.min(99, x.qty + qty) } : x)) : [...xs, { key, dishId, variantId, qty }];
    });
  }, []);
  const setQty = useCallback((key: string, qty: number) => {
    setItems((xs) => (qty <= 0 ? xs.filter((x) => x.key !== key) : xs.map((x) => (x.key === key ? { ...x, qty: Math.min(99, qty) } : x))));
  }, []);
  const clear = useCallback(() => setItems([]), []);
  return { items, add, setQty, clear };
}
