"use client";
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { EmptyState, ToastProvider, useToast } from "@/components/ui";
import type { Locale } from "@/config/site";
import { IconWifiOff } from "@/components/icons";
import { applyBranch, menuBranches } from "@/lib/branch-menu";
import { menuTheme } from "@/lib/color";
import { zonedParts } from "@/lib/hours";
import { menuStrings, tr } from "@/lib/i18n";
import type { PublicDish, PublicMenu } from "@/lib/menu-types";
import { slugify } from "@/lib/slug";
import { normalizeSearch } from "@/lib/text";
import { CategoryNav } from "./CategoryNav";
import { DishRow } from "./DishRow";
import { DishSheet } from "./DishSheet";
import { Hero, InfoBar } from "./Hero";
import { useBranch, useLocale, useNow, useOnline, useSelection, useTableLabel, useTracker } from "./hooks";
import { BranchSheet, HoursSheet, MenuFooter } from "./MenuFooter";
import { DishCarousel } from "./Popular";
import { resolveLines, SelectionBar, SelectionSheet } from "./Selection";

const LANGUAGES: Locale[] = ["fr", "en", "ar"];

export function MenuView({ menu, renderedOn, preview = false }: { menu: PublicMenu; renderedOn: string; preview?: boolean }) {
  const r = menu.restaurant;
  const { mode, vars } = menuTheme(r.accent_color, r.menu_theme === "dark" ? "dark" : "light", r.menu_bg);
  const style = vars as CSSProperties;
  return (
    <div data-theme={mode} style={style} className="min-h-dvh bg-canvas text-ink">
      <ToastProvider>
        <Menu menu={menu} renderedOn={renderedOn} preview={preview} />
      </ToastProvider>
    </div>
  );
}

function Menu({ menu: base, renderedOn, preview }: { menu: PublicMenu; renderedOn: string; preview: boolean }) {
  // Several locations: the diner's location (from the table QR code or their choice) decides
  // the address, phone, WhatsApp, hours and dish changes shown.
  const branches = menuBranches(base);
  const [branchSlug, chooseBranch, branchReady] = useBranch(base.restaurant.id, branches.map((b) => b.slug));
  const branch = branches.find((b) => b.slug === branchSlug) ?? branches.find((b) => b.is_main) ?? null;
  const menu = useMemo(() => applyBranch(base, branch), [base, branch]);
  const otherBranch = branch && !branch.is_main ? branch : null;
  const [branchOpen, setBranchOpen] = useState(false);
  // Opened from the restaurant's public link (not a table QR code) with no earlier choice:
  // ask once which location, so the WhatsApp order goes to the right place.
  useEffect(() => {
    if (!preview && branchReady && branches.length > 1 && !branchSlug) setBranchOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchReady]);
  const r = menu.restaurant;
  const { toast } = useToast();
  // French, English and Arabic are always offered: the interface is translated, and a dish
  // without a translation shows its French name and description.
  const languages = LANGUAGES;
  const [locale, setLocale] = useLocale(r.default_locale, languages);
  const t = menuStrings[locale];
  const now = useNow();
  const online = useOnline();
  const table = useTableLabel(r.id);
  const track = useTracker(r.id, table, !preview, otherBranch?.slug ?? null);
  const selection = useSelection(r.id);

  const [openDishId, setOpenDishId] = useState<string | null>(null);
  const [selectionOpen, setSelectionOpen] = useState(false);
  const [hoursOpen, setHoursOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<string | null>(menu.categories[0]?.id ?? null);

  const dishes = useMemo(() => {
    const m = new Map<string, PublicDish>();
    menu.categories.forEach((c) => c.dishes.forEach((d) => m.set(d.id, d)));
    return m;
  }, [menu]);

  const popular = useMemo(() => {
    const withImg = [...dishes.values()].filter((d) => d.image_path && d.available);
    const tagged = withImg.filter((d) => d.tags.includes("popular") || d.tags.includes("house"));
    return (tagged.length >= 3 ? tagged : withImg).slice(0, 6);
  }, [dishes]);

  const today = now ? zonedParts(now, r.timezone) : null;
  const todayIso = today?.isoDate ?? renderedOn;
  const specials = useMemo(() => menu.specials.filter((s) => s.valid_on === todayIso), [menu.specials, todayIso]);
  // Each dish of the day behaves like a dish (sheet, "+", WhatsApp order) at its menu-of-the-day price.
  const specialDishes = useMemo<PublicDish[]>(() => specials.map((sp) => ({
    id: `jour-${sp.id}`,
    name_fr: sp.title_fr, name_en: sp.title_en, name_ar: sp.title_ar ?? null,
    description_fr: sp.description_fr, description_en: sp.description_en, description_ar: sp.description_ar ?? null,
    price_fcfa: sp.price_fcfa, image_path: sp.image_path ?? r.cover_path, tags: [], available: true, variants: [],
  })), [specials, r.cover_path]);
  const allDishes = useMemo(() => new Map([...dishes, ...specialDishes.map((d) => [d.id, d] as const)]), [dishes, specialDishes]);

  const q = normalizeSearch(query);
  const visibleCategories = useMemo(() => {
    if (!q) return menu.categories;
    return menu.categories
      .map((c) => ({
        ...c,
        dishes: c.dishes.filter((d) => normalizeSearch(`${d.name_fr} ${d.name_en ?? ""} ${d.name_ar ?? ""} ${d.description_fr ?? ""} ${d.description_en ?? ""} ${d.description_ar ?? ""} ${c.name_fr} ${c.name_ar ?? ""}`).includes(q)),
      }))
      .filter((c) => c.dishes.length > 0);
  }, [menu, q]);

  // Scroll-spy for the sticky category bar.
  useEffect(() => {
    if (searching) return;
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-section]"));
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.getAttribute("data-section"));
      },
      { rootMargin: "-80px 0px -65% 0px" },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [searching, menu]);

  // Readable section anchors from the category names ("#grillades"), never database ids.
  const anchors = useMemo(() => {
    const used = new Set<string>();
    return new Map(menu.categories.map((c) => {
      const base = slugify(c.name_fr) || "categorie";
      let a = base;
      for (let n = 2; used.has(a); n++) a = `${base}-${n}`;
      used.add(a);
      return [c.id, a] as const;
    }));
  }, [menu]);

  const scrollTo = useCallback((id: string) => {
    setActive(id);
    document.getElementById(anchors.get(id) ?? "")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }, [anchors]);

  const openDish = useCallback((id: string) => {
    if (!allDishes.has(id)) return;
    setOpenDishId(id);
    // Dishes of the day are counted on the dish they come from (if any).
    const real = id.startsWith("jour-") ? specials.find((sp) => `jour-${sp.id}` === id)?.dish_id : id;
    if (real) track("dish_view", real);
  }, [allDishes, specials, track]);

  /** "+" on a card: add straight away when there is nothing to choose, otherwise open the dish. */
  const quickAdd = useCallback((d: PublicDish) => {
    if (d.variants.length > 1) { openDish(d.id); return; }
    selection.add(d.id, d.variants[0]?.id ?? null, 1);
    toast(`${tr(d, "name", locale)} · ${t.added.toLowerCase()}`);
  }, [locale, openDish, selection, t.added, toast]);

  const share = useCallback(async () => {
    track("share");
    const url = `${window.location.origin}/${r.slug}${otherBranch ? `?b=${otherBranch.slug}` : ""}`;
    try {
      if (navigator.share) { await navigator.share({ title: r.name, text: tr(r, "tagline", locale) || r.name, url }); return; }
      await navigator.clipboard.writeText(url);
      toast(t.linkCopied, "success");
    } catch {}
  }, [locale, r, t.linkCopied, toast, track, otherBranch]);

  const lines = resolveLines(selection.items, allDishes, locale);
  const count = lines.reduce((s, l) => s + l.item.qty, 0);
  const total = lines.reduce((s, l) => s + (l.unit ?? 0) * l.item.qty, 0);
  const qtyOf = useCallback((id: string) => selection.items.filter((i) => i.dishId === id).reduce((s, i) => s + i.qty, 0), [selection.items]);
  const canOrder = Boolean(r.whatsapp);

  return (
    <div dir={locale === "ar" ? "rtl" : "ltr"} lang={locale} data-menu-root>
      <div className="mx-auto max-w-2xl lg:max-w-6xl lg:px-6 lg:pt-6">
      {!online && (
        <p role="status" className="sticky top-0 z-40 flex items-center justify-center gap-2 bg-ink px-4 py-2 text-sm text-canvas">
          <IconWifiOff size={16} /> {t.offline}
        </p>
      )}
      <Hero menu={menu} t={t} locale={locale} setLocale={setLocale} languages={languages} onShare={share} />
      <InfoBar menu={menu} t={t} locale={locale} now={now} branchName={branch?.name ?? null} onBranch={() => setBranchOpen(true)} onHours={() => setHoursOpen(true)} onCall={() => track("call_tap")} onMaps={() => track("maps_tap")} />

      {menu.categories.length === 0 ? (
        <EmptyState icon="🍽️" title={t.emptyMenu} description={t.emptyMenuHint} className="mt-6" />
      ) : (
        <>
          {!q && !searching && (
            <>
              <DishCarousel id="specials" title={t.specials} dishes={specialDishes} locale={locale} t={t} qtyOf={qtyOf} canOrder={canOrder} onOpen={openDish} onQuickAdd={quickAdd} />
              <DishCarousel id="popular" title={t.popular} dishes={popular} minCount={2} locale={locale} t={t} qtyOf={qtyOf} canOrder={canOrder} onOpen={openDish} onQuickAdd={quickAdd} />
            </>
          )}

          <CategoryNav
            className="mt-6"
            items={menu.categories.map((c) => ({ id: c.id, anchor: anchors.get(c.id) ?? "", label: tr(c, "name", locale) }))}
            active={active} onSelect={scrollTo} t={t}
            searching={searching} setSearching={setSearching} query={query} setQuery={setQuery}
          />

          <div className="flex flex-col gap-4 pt-2">
            {visibleCategories.length === 0 && <EmptyState icon="🔍" title={t.noResults(query)} description={t.noResultsHint} />}
            {visibleCategories.map((c) => (
              <section key={c.id} id={anchors.get(c.id)} data-section={c.id} aria-labelledby={`h-${c.id}`} className="scroll-mt-16 px-4 pt-4 lg:px-0 lg:pt-8">
                <h2 id={`h-${c.id}`} className="text-[22px] font-extrabold">{tr(c, "name", locale)}</h2>
                {tr(c, "description", locale) && <p className="mt-1 text-sm text-ink-muted">{tr(c, "description", locale)}</p>}
                <ul className="mt-1 divide-y divide-line lg:mt-3 lg:grid lg:grid-cols-2 lg:gap-x-10 lg:divide-y-0">
                  {c.dishes.map((d) => (
                    <li key={d.id} className="lg:border-b lg:border-line">
                      <DishRow dish={d} locale={locale} t={t} qty={qtyOf(d.id)} canOrder={canOrder} onOpen={() => openDish(d.id)} onQuickAdd={() => quickAdd(d)} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
      </div>

      <MenuFooter menu={menu} t={t} branches={branches} current={branch?.slug ?? null} onChooseBranch={chooseBranch} />

      <DishSheet
        dish={openDishId ? allDishes.get(openDishId) ?? null : null}
        locale={locale} t={t} canOrder={canOrder}
        onClose={() => setOpenDishId(null)}
        onAdd={(d, v, qty) => { selection.add(d.id, v, qty); setOpenDishId(null); toast(`${tr(d, "name", locale)} · ${t.added.toLowerCase()}`); }}
      />
      <BranchSheet open={branchOpen} branches={branches} current={branchSlug} t={t}
        onChoose={(slug) => { chooseBranch(slug); setBranchOpen(false); }}
        onClose={() => { if (!branchSlug && branch) chooseBranch(branch.slug); setBranchOpen(false); }} />
      <HoursSheet open={hoursOpen} onClose={() => setHoursOpen(false)} menu={menu} t={t} todayWeekday={today?.weekday ?? null} />
      {canOrder && (
        <>
          <SelectionBar count={count} total={total} t={t} onOpen={() => setSelectionOpen(true)} />
          <SelectionSheet
            open={selectionOpen} onClose={() => setSelectionOpen(false)} lines={lines} t={t} locale={locale}
            restaurantName={otherBranch ? `${r.name} – ${otherBranch.name}` : r.name} whatsapp={r.whatsapp!} table={table} setQty={selection.setQty}
            onSend={() => track("whatsapp_tap")}
          />
        </>
      )}
    </div>
  );
}
