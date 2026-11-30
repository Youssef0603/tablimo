/** Admin address of a restaurant: its menu link, readable (the id only if the link clashes with a page). */
export function adminRestaurantPath(r: { slug: string; id: string }, sub = ""): string {
  return `/admin/restaurants/${r.slug === "nouveau" ? r.id : r.slug}${sub}`;
}
