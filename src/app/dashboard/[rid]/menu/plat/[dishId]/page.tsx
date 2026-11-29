import { notFound } from "next/navigation";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { getT } from "@/i18n/server";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { DishForm } from "./dish-form";

export default async function DishPage({ params, searchParams }: { params: Promise<{ rid: string; dishId: string }>; searchParams: Promise<{ categorie?: string }> }) {
  const { rid, dishId } = await params;
  const { categorie } = await searchParams;
  const { supabase, restaurant } = await getRestaurantContext(rid);
  const t = await getT();
  const { data: categories } = await supabase.from("categories").select("id, name_fr").eq("restaurant_id", rid).order("position");
  let dish = null;
  if (dishId !== "nouveau") {
    const { data } = await supabase.from("dishes").select("*, dish_variants(id, name_fr, name_en, name_ar, price_fcfa, position)").eq("id", dishId).eq("restaurant_id", rid).maybeSingle();
    if (!data) notFound();
    dish = { ...data, dish_variants: [...data.dish_variants].sort((a, b) => a.position - b.position) };
  }
  const plan = restaurant.plan as { features?: { translations?: boolean } } | null;
  return (
    <>
      <PageHeader title={dish ? t.menuEditor.dish.editTitle : t.menuEditor.dish.newTitle} back={`/dashboard/${rid}/menu`} />
      <DishForm
        rid={rid}
        dish={dish}
        categories={categories ?? []}
        defaultCategory={categorie ?? categories?.[0]?.id ?? ""}
        translations={plan?.features?.translations !== false}
      />
    </>
  );
}
