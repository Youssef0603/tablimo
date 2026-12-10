import { PageHeader } from "@/components/dashboard/PageHeader";
import { getT } from "@/i18n/server";
import { zonedParts } from "@/lib/hours";
import { loadEditableMenu } from "@/server/services/menu-admin";
import { getActiveBranch } from "@/server/services/branches";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { SpecialsEditor } from "./specials-editor";

export default async function SpecialsPage({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Promise<{ jour?: string }> }) {
  const { rid: ref } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const { jour } = await searchParams;
  const { supabase, restaurant } = await getRestaurantContext(rid);
  const t = await getT();
  const today = zonedParts(new Date(), restaurant.timezone).isoDate;
  const tomorrow = zonedParts(new Date(Date.now() + 864e5), restaurant.timezone).isoDate;
  const yesterday = zonedParts(new Date(Date.now() - 864e5), restaurant.timezone).isoDate;
  const day = jour === "demain" ? tomorrow : today;
  // Several locations: the dishes of the day of the location picked at the top, and those for all locations.
  const loc = await getActiveBranch(supabase, rid);
  const forLoc = loc.multi ? `branch_id.is.null,branch_id.eq.${loc.active.id}` : null;
  const todayQ = supabase.from("daily_specials").select("id, title_fr, description_fr, price_fcfa, dish_id, image_path, branch_id").eq("restaurant_id", rid).eq("valid_on", day);
  const yesterdayQ = supabase.from("daily_specials").select("*", { count: "exact", head: true }).eq("restaurant_id", rid).eq("valid_on", yesterday);
  const [{ data: specials }, menu, { count: yesterdayCount }] = await Promise.all([
    (forLoc ? todayQ.or(forLoc) : todayQ).order("position").order("created_at"),
    loadEditableMenu(supabase, rid),
    forLoc ? yesterdayQ.or(forLoc) : yesterdayQ,
  ]);
  const all = menu.flatMap((c) => c.dishes);
  const dishPhoto = new Map(all.map((d) => [d.id, d.image_path]));
  const dishes = all.map((d) => ({
    id: d.id, name: d.name_fr, nameEn: d.name_en, nameAr: d.name_ar, price: d.price_fcfa ?? d.dish_variants[0]?.price_fcfa ?? null,
    description: d.description_fr, descriptionEn: d.description_en, descriptionAr: d.description_ar,
  }));
  return (
    <>
      <PageHeader title={t.menuEditor.specials.title} back={`${dash}`} subtitle={t.menuEditor.specials.subtitle} />
      <SpecialsEditor
        rid={rid}
        basePath={`${dash}/menu-du-jour`}
        day={day}
        isTomorrow={day === tomorrow}
        yesterday={yesterday}
        canCopyYesterday={(yesterdayCount ?? 0) > 0 && day === today}
        specials={(specials ?? []).map((s) => ({ ...s, image: s.image_path ?? (s.dish_id ? dishPhoto.get(s.dish_id) ?? null : null) }))}
        dishes={dishes}
        location={loc.multi ? { id: loc.active.id, name: loc.active.name } : null}
      />
    </>
  );
}
