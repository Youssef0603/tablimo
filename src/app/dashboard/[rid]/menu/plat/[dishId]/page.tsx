import { notFound } from "next/navigation";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { getT } from "@/i18n/server";
import { loadDishCategories, loadDishForEdit } from "@/server/services/menu-admin";
import { getActiveBranch } from "@/server/services/branches";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { DishForm } from "./dish-form";

export default async function DishPage({ params, searchParams }: { params: Promise<{ rid: string; dishId: string }>; searchParams: Promise<{ categorie?: string }> }) {
  const { rid: ref, dishId } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const { categorie } = await searchParams;
  const { supabase, restaurant } = await getRestaurantContext(rid);
  const t = await getT();
  const { categories, defaultCategory } = await loadDishCategories(supabase, rid, categorie);
  const dish = dishId === "nouveau" ? null : await loadDishForEdit(supabase, rid, dishId);
  if (dishId !== "nouveau" && !dish) notFound();
  const loc = await getActiveBranch(supabase, rid);
  const plan = restaurant.plan as { features?: { translations?: boolean } } | null;
  return (
    <>
      <PageHeader title={dish ? t.menuEditor.dish.editTitle : t.menuEditor.dish.newTitle} back={`${dash}/menu`} />
      <DishForm
        rid={rid}
        menuHref={`${dash}/menu`}
        dishHrefPrefix={`${dash}/menu/plat`}
        dish={dish}
        categories={categories}
        defaultCategory={defaultCategory}
        translations={plan?.features?.translations !== false}
        location={loc.multi ? { id: loc.active.id, name: loc.active.name } : null}
      />
    </>
  );
}
