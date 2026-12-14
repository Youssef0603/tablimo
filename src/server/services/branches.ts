import "server-only";
import type { createUserClient } from "@/server/db/clients";
import { loadEditableMenu } from "@/server/services/menu-admin";

type SB = Awaited<ReturnType<typeof createUserClient>>;

export type BranchRow = { id: string; slug: string; name: string; address: string | null; phone: string | null; whatsapp: string | null; maps_url: string | null; is_main: boolean };

export async function loadBranches(supabase: SB, rid: string): Promise<BranchRow[]> {
  const { data } = await supabase.from("branches").select("id, slug, name, address, phone, whatsapp, maps_url, is_main")
    .eq("restaurant_id", rid).order("is_main", { ascending: false }).order("position").order("created_at");
  return data ?? [];
}

/** Everything the page of one location needs: details, hours, the menu and this location's dish changes. */
export async function loadBranchPage(supabase: SB, rid: string, slug: string) {
  const { data: branch } = await supabase.from("branches").select("id, slug, name, address, phone, whatsapp, maps_url, is_main")
    .eq("restaurant_id", rid).eq("slug", slug).maybeSingle();
  if (!branch) return null;
  const [{ data: hours }, { data: overrides }, menu] = await Promise.all([
    supabase.from("opening_hours").select("weekday, opens_at, closes_at").eq("restaurant_id", rid).eq("branch_id", branch.id).order("weekday").order("opens_at"),
    supabase.from("branch_dish_overrides").select("dish_id, price_fcfa, available, hidden").eq("restaurant_id", rid).eq("branch_id", branch.id),
    loadEditableMenu(supabase, rid),
  ]);
  return {
    branch,
    hours: (hours ?? []).map((h) => ({ weekday: h.weekday, opens_at: h.opens_at.slice(0, 5), closes_at: h.closes_at.slice(0, 5) })),
    overrides: overrides ?? [],
    categories: menu.map((c) => ({
      id: c.id, name: c.name_fr,
      dishes: c.dishes.map((d) => ({ id: d.id, slug: d.slug, name: d.name_fr, price: d.price_fcfa, hasVariants: d.dish_variants.length > 0, available: d.available, image: d.image_path })),
    })),
  };
}
export type BranchPageData = NonNullable<Awaited<ReturnType<typeof loadBranchPage>>>;

/** QR page data for one location (?etablissement=slug, default: the main one). */
export async function loadQrForBranch(supabase: SB, rid: string, restaurantSlug: string, wanted: string | undefined) {
  const branches = await loadBranches(supabase, rid);
  const branch = branches.find((b) => b.slug === wanted) ?? branches.find((b) => b.is_main) ?? null;
  const other = branch && !branch.is_main ? branch : null;
  const q = supabase.from("table_codes").select("id, label, zone").eq("restaurant_id", rid);
  const { data: tables } = await (other ? q.eq("branch_id", other.id) : q.is("branch_id", null)).order("created_at");
  // With several locations every QR code names its location, the main one included: a code printed for
  // a table opens that location directly instead of asking "Choose your location".
  const path = branch && branches.length > 1 ? `/${restaurantSlug}?b=${encodeURIComponent(branch.slug)}` : `/${restaurantSlug}`;
  return {
    branches: branches.map(({ id, slug, name, is_main }) => ({ id, slug, name, is_main })),
    branch: branch ? { id: branch.id, slug: branch.slug, name: branch.name, is_main: branch.is_main } : null,
    tables: tables ?? [],
    path,
  };
}

/** Cookie remembering the location picked at the top of the panel, per restaurant. */
export const activeBranchCookie = (rid: string) => `tablimo_branch_${rid}`;

/**
 * The location the panel is working on (selector at the top). Only when the restaurant has
 * two or more locations; default: the main one. `other` is set when it isn't the main one.
 */
export async function getActiveBranch(supabase: SB, rid: string) {
  const branches = await loadBranches(supabase, rid);
  if (branches.length < 2) return { branches, active: null, other: null, multi: false } as const;
  const { cookies } = await import("next/headers");
  const wanted = (await cookies()).get(activeBranchCookie(rid))?.value;
  const active = branches.find((b) => b.slug === wanted) ?? branches.find((b) => b.is_main) ?? branches[0]!;
  return { branches, active, other: active.is_main ? null : active, multi: true } as const;
}
