import type { PublicBranch, PublicMenu } from "@/lib/menu-types";

/** The locations a diner can choose from (only when there are two or more). */
export function menuBranches(menu: PublicMenu): PublicBranch[] {
  return (menu.branches?.length ?? 0) > 1 ? menu.branches! : [];
}

/**
 * The menu as seen at one location: its address, phone, WhatsApp, hours and dish changes
 * (hidden, sold out, other price). The main location keeps the restaurant's own contact details and hours.
 * Runs on the phone, so the cached menu page stays one page per restaurant.
 */
export function applyBranch(menu: PublicMenu, branch: PublicBranch | null): PublicMenu {
  if (!branch) return menu;
  const r = menu.restaurant;
  // Dishes of the day for this location, or for all locations.
  const specials = menu.specials.filter((s) => !s.branch_slug || s.branch_slug === branch.slug);
  const changes = new Map(branch.overrides.map((o) => [o.dish_id, o]));
  const categories = menu.categories
    .map((c) => ({
      ...c,
      dishes: c.dishes
        .filter((d) => !changes.get(d.id)?.hidden)
        .map((d) => {
          const o = changes.get(d.id);
          if (!o) return d;
          return {
            ...d,
            available: o.available ?? d.available,
            price_fcfa: o.price_fcfa != null && d.variants.length === 0 ? o.price_fcfa : d.price_fcfa,
          };
        }),
    }))
    .filter((c) => c.dishes.length > 0);
  // The main location is the restaurant itself: same address, phone and hours.
  if (branch.is_main) return { ...menu, specials, categories };
  return {
    ...menu,
    restaurant: {
      ...r,
      address: branch.address,
      maps_url: branch.maps_url,
      latitude: null, longitude: null,
      phone: branch.phone ?? r.phone,
      whatsapp: branch.whatsapp ?? r.whatsapp,
    },
    hours: branch.hours.length ? branch.hours : menu.hours,
    specials,
    categories,
  };
}

/** Menu path of a location: /slug for the main one, /slug?b=cocody for the others. */
export function branchMenuPath(restaurantSlug: string, branch: { slug: string; is_main: boolean } | null): string {
  return branch && !branch.is_main ? `/${restaurantSlug}?b=${encodeURIComponent(branch.slug)}` : `/${restaurantSlug}`;
}
