import "server-only";
import { unstable_cache, revalidatePath, revalidateTag } from "next/cache";
import { headers } from "next/headers";
import { after } from "next/server";
import { createAnonClient } from "@/server/db/clients";
import type { PublicMenu } from "@/lib/menu-types";

export const menuTag = (slug: string) => `menu:${slug.toLowerCase()}`;
/** Bump when the shape of get_public_menu() changes, so cached menus from a previous deploy are ignored. */
const MENU_CACHE_VERSION = "v3";
export const MENU_SLUGS_TAG = "menu-slugs";

/**
 * Public menu, cached in the Next data cache (and at the CDN via ISR) under tag `menu:{slug}`.
 * A diner's visit normally never reaches the database: the cache is invalidated
 * when the owner edits the menu (see invalidateMenu), with a 1-hour safety refresh
 * so "menu of the day" rolls over at midnight.
 */
export function getPublicMenu(slug: string): Promise<PublicMenu | null> {
  const key = slug.toLowerCase();
  return unstable_cache(
    async () => {
      const { data, error } = await createAnonClient().rpc("get_public_menu", { p_slug: key });
      if (error) throw new Error(`get_public_menu failed: ${error.message}`);
      return (data as unknown as PublicMenu | null) ?? null;
    },
    ["public-menu", MENU_CACHE_VERSION, key],
    { tags: [menuTag(key)], revalidate: 3600 },
  )();
}

export const listPublicSlugs = unstable_cache(
  async () => {
    const { data } = await createAnonClient().rpc("list_public_slugs");
    return data ?? [];
  },
  ["public-slugs"],
  { tags: [MENU_SLUGS_TAG], revalidate: 3600 },
);

/** Call after any change that affects a public menu. */
/** `warm: false` skips re-rendering right away (bulk refreshes): the page is rebuilt on its next visit. */
export function invalidateMenu(slug: string, opts: { slugListChanged?: boolean; warm?: boolean } = {}) {
  revalidateTag(menuTag(slug));
  // Also purge the page itself: a cached 404 (menu not yet published, or suspended)
  // carries no data tag, so the tag alone would leave it stale for up to an hour.
  revalidatePath(`/${slug.toLowerCase()}`);
  if (opts.warm !== false) warmMenu(slug);
  if (opts.slugListChanged) revalidateTag(MENU_SLUGS_TAG);
}

/**
 * On-demand ISR serves one stale response before regenerating. Request the page ourselves
 * right after the owner's action so the next real visitor (often the owner checking) gets fresh content.
 */
function warmMenu(slug: string) {
  try {
    after(async () => {
      try {
        const h = await headers();
        const host = h.get("x-forwarded-host") ?? h.get("host");
        if (!host) return;
        const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
        const url = `${proto}://${host}/${slug.toLowerCase()}`;
        await fetch(url, { headers: { "x-tablimo-warm": "1" }, cache: "no-store" });
        await new Promise((r) => setTimeout(r, 300));
        await fetch(url, { headers: { "x-tablimo-warm": "1" }, cache: "no-store" });
      } catch {
        // Best effort only.
      }
    });
  } catch {
    // Outside a request (tests, scripts): nothing to warm.
  }
}
