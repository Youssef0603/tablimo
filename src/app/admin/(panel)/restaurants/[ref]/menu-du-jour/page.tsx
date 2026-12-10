import { getT } from "@/i18n/server";
import { zonedParts } from "@/lib/hours";
import { loadEditableMenu } from "@/server/services/menu-admin";
import { getActiveBranch } from "@/server/services/branches";
import { AdminSpecials } from "./admin-specials";
import { loadAdminRestaurant } from "../data";
import { adminRestaurantPath } from "../../../paths";

export default async function AdminSpecialsPage({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ jour?: string }> }) {
  const { ref } = await params;
  const { jour } = await searchParams;
  const { supabase, r } = await loadAdminRestaurant(ref);
  const id = r.id;
  const t = (await getT()).admin;
  const today = zonedParts(new Date(), r.timezone).isoDate;
  const tomorrow = zonedParts(new Date(Date.now() + 864e5), r.timezone).isoDate;
  const yesterday = zonedParts(new Date(Date.now() - 864e5), r.timezone).isoDate;
  const day = jour === "demain" ? tomorrow : today;
  // Several locations: the dishes of the day of the location picked at the top, and those for all locations.
  const loc = await getActiveBranch(supabase, id);
  const forLoc = loc.multi ? `branch_id.is.null,branch_id.eq.${loc.active.id}` : null;
  const todayQ = supabase.from("daily_specials").select("id, title_fr, description_fr, price_fcfa, dish_id, image_path, branch_id").eq("restaurant_id", id).eq("valid_on", day);
  const yesterdayQ = supabase.from("daily_specials").select("*", { count: "exact", head: true }).eq("restaurant_id", id).eq("valid_on", yesterday);
  const [{ data: specials }, menu, { count: yesterdayCount }] = await Promise.all([
    (forLoc ? todayQ.or(forLoc) : todayQ).order("position").order("created_at"),
    loadEditableMenu(supabase, id),
    forLoc ? yesterdayQ.or(forLoc) : yesterdayQ,
  ]);
  const dayLabel = new Date(`${day}T00:00:00Z`).toLocaleDateString(t.intl, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const all = menu.flatMap((c) => c.dishes);
  const dishPhoto = new Map(all.map((d) => [d.id, d.image_path]));
  const dishes = all.map((d) => ({
    id: d.id, name: d.name_fr, nameEn: d.name_en, nameAr: d.name_ar, price: d.price_fcfa ?? d.dish_variants[0]?.price_fcfa ?? null,
    description: d.description_fr, descriptionEn: d.description_en, descriptionAr: d.description_ar,
  }));
  return (
    <AdminSpecials rid={id} base={adminRestaurantPath(r, "/menu-du-jour")} day={day} dayLabel={dayLabel} isTomorrow={day === tomorrow} yesterday={yesterday}
      canCopyYesterday={(yesterdayCount ?? 0) > 0 && day === today} specials={(specials ?? []).map((s) => ({ ...s, image: s.image_path ?? (s.dish_id ? dishPhoto.get(s.dish_id) ?? null : null) }))}
      dishes={dishes} location={loc.multi ? { id: loc.active.id, name: loc.active.name } : null} />
  );
}
