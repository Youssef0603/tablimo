import { PageHeader } from "@/components/dashboard/PageHeader";
import { getT } from "@/i18n/server";
import { zonedParts } from "@/lib/hours";
import { loadEditableMenu } from "@/server/services/menu-admin";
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
  const [{ data: specials }, menu, { count: yesterdayCount }] = await Promise.all([
    supabase.from("daily_specials").select("id, title_fr, description_fr, price_fcfa, dish_id, image_path").eq("restaurant_id", rid).eq("valid_on", day).order("position").order("created_at"),
    loadEditableMenu(supabase, rid),
    supabase.from("daily_specials").select("*", { count: "exact", head: true }).eq("restaurant_id", rid).eq("valid_on", yesterday),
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
      />
    </>
  );
}
