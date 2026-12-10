import "server-only";
import type { createUserClient } from "@/server/db/clients";

type SB = Awaited<ReturnType<typeof createUserClient>>;

/** Full editable menu of a restaurant (RLS applies). */
export async function loadEditableMenu(supabase: SB, rid: string) {
  const { data, error } = await supabase
    .from("categories")
    .select("id, slug, name_fr, name_en, name_ar, visible, position, dishes(id, slug, name_fr, name_en, name_ar, description_fr, description_en, description_ar, price_fcfa, image_path, available, visible, position, tags, dish_variants(id, name_fr, price_fcfa, position))")
    .eq("restaurant_id", rid)
    .order("position")
    .order("created_at");
  if (error) throw error;
  return (data ?? []).map((c) => ({
    ...c,
    dishes: [...c.dishes]
      .sort((a, b) => a.position - b.position)
      .map((d) => ({ ...d, dish_variants: [...d.dish_variants].sort((a, b) => a.position - b.position) })),
  }));
}
export type EditableCategory = Awaited<ReturnType<typeof loadEditableMenu>>[number];
export type EditableDish = EditableCategory["dishes"][number];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** A dish for the edit page, from its readable slug (or an old id link). Null if not found. */
export async function loadDishForEdit(supabase: SB, rid: string, ref: string) {
  const key = decodeURIComponent(ref).toLowerCase();
  const { data } = await supabase.from("dishes").select("*, dish_variants(id, name_fr, name_en, name_ar, price_fcfa, position)")
    .eq("restaurant_id", rid).eq(UUID.test(key) ? "id" : "slug", key).maybeSingle();
  return data ? { ...data, dish_variants: [...data.dish_variants].sort((a, b) => a.position - b.position) } : null;
}

/** Categories for the dish form, and the one named in "?categorie=" (slug or old id). */
export async function loadDishCategories(supabase: SB, rid: string, wanted?: string) {
  const { data } = await supabase.from("categories").select("id, slug, name_fr").eq("restaurant_id", rid).order("position");
  const list = data ?? [];
  const pick = wanted ? list.find((c) => c.slug === wanted || c.id === wanted) : undefined;
  return { categories: list.map(({ id, name_fr }) => ({ id, name_fr })), defaultCategory: pick?.id ?? list[0]?.id ?? "" };
}
