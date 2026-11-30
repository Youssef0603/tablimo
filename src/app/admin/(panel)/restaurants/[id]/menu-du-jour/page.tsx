import { SpecialsEditor } from "@/app/dashboard/[rid]/menu-du-jour/specials-editor";
import { zonedParts } from "@/lib/hours";
import { loadEditableMenu } from "@/server/services/menu-admin";
import { Panel } from "../../../ui";
import { loadAdminRestaurant } from "../data";

export default async function AdminSpecialsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ jour?: string }> }) {
  const { id } = await params;
  const { jour } = await searchParams;
  const { supabase, r } = await loadAdminRestaurant(id);
  const today = zonedParts(new Date(), r.timezone).isoDate;
  const tomorrow = zonedParts(new Date(Date.now() + 864e5), r.timezone).isoDate;
  const yesterday = zonedParts(new Date(Date.now() - 864e5), r.timezone).isoDate;
  const day = jour === "demain" ? tomorrow : today;
  const [{ data: specials }, menu, { count: yesterdayCount }] = await Promise.all([
    supabase.from("daily_specials").select("id, title_fr, description_fr, price_fcfa, dish_id").eq("restaurant_id", id).eq("valid_on", day).order("position").order("created_at"),
    loadEditableMenu(supabase, id),
    supabase.from("daily_specials").select("*", { count: "exact", head: true }).eq("restaurant_id", id).eq("valid_on", yesterday),
  ]);
  return (
    <Panel title="Menu du jour" description="Affiché en grand en haut du menu, seulement le jour choisi." className="max-w-2xl">
      <SpecialsEditor rid={id} basePath={`/admin/restaurants/${id}/menu-du-jour`} day={day} isTomorrow={day === tomorrow} yesterday={yesterday}
        canCopyYesterday={(yesterdayCount ?? 0) > 0 && day === today} specials={specials ?? []}
        dishes={menu.flatMap((c) => c.dishes.map((d) => ({ id: d.id, name: d.name_fr, nameAr: d.name_ar, price: d.price_fcfa ?? d.dish_variants[0]?.price_fcfa ?? null, description: d.description_fr, descriptionAr: d.description_ar })))} />
    </Panel>
  );
}
