import "server-only";
import { unstable_cache, revalidateTag } from "next/cache";
import { createAnonClient } from "@/server/db/clients";
import type { PublicMenu } from "@/lib/menu-types";

export const menuTag = (slug: string) => `menu:${slug.toLowerCase()}`;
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
    ["public-menu", key],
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
export function invalidateMenu(slug: string, opts: { slugListChanged?: boolean } = {}) {
  revalidateTag(menuTag(slug));
  if (opts.slugListChanged) revalidateTag(MENU_SLUGS_TAG);
}
