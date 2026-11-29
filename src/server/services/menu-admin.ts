import "server-only";
import type { createUserClient } from "@/server/db/clients";

type SB = Awaited<ReturnType<typeof createUserClient>>;

/** Full editable menu of a restaurant (RLS applies). */
export async function loadEditableMenu(supabase: SB, rid: string) {
  const { data, error } = await supabase
    .from("categories")
    .select("id, name_fr, name_en, name_ar, visible, position, dishes(id, name_fr, name_en, name_ar, description_fr, description_ar, price_fcfa, image_path, available, visible, position, tags, dish_variants(id, name_fr, price_fcfa, position))")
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
