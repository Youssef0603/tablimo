import Link from "next/link";
import { notFound } from "next/navigation";
import { IconChevronLeft } from "@/components/icons";
import { DishForm } from "@/app/dashboard/[rid]/menu/plat/[dishId]/dish-form";
import { Panel } from "../../../../ui";
import { loadAdminRestaurant } from "../../data";
import { adminRestaurantPath } from "../../../../paths";

export default async function AdminDishPage({ params, searchParams }: { params: Promise<{ ref: string; dishId: string }>; searchParams: Promise<{ categorie?: string }> }) {
  const { ref, dishId } = await params;
  const { categorie } = await searchParams;
  const { supabase, r } = await loadAdminRestaurant(ref);
  const id = r.id;
  const { data: categories } = await supabase.from("categories").select("id, name_fr").eq("restaurant_id", id).order("position");
  let dish = null;
  if (dishId !== "nouveau") {
    if (!/^[0-9a-f-]{36}$/.test(dishId)) notFound();
    const { data } = await supabase.from("dishes").select("*, dish_variants(id, name_fr, name_en, name_ar, price_fcfa, position)").eq("id", dishId).eq("restaurant_id", id).maybeSingle();
    if (!data) notFound();
    dish = { ...data, dish_variants: [...data.dish_variants].sort((a, b) => a.position - b.position) };
  }
  const menu = adminRestaurantPath(r, "/menu");
  return (
    <div className="mx-auto max-w-3xl">
      <Link href={menu} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-ink-muted hover:text-ink"><IconChevronLeft size={16} /> Menu</Link>
      <Panel title={dish ? dish.name_fr : "Nouveau plat"}>
        <DishForm rid={id} dish={dish} categories={categories ?? []} defaultCategory={categorie ?? categories?.[0]?.id ?? ""} translations
          menuHref={menu} dishHrefPrefix={menu} desktop />
      </Panel>
    </div>
  );
}
