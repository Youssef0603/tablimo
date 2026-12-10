import Link from "next/link";
import { notFound } from "next/navigation";
import { IconChevronLeft } from "@/components/icons";
import { loadDishCategories, loadDishForEdit } from "@/server/services/menu-admin";
import { getActiveBranch } from "@/server/services/branches";
import { DishForm } from "@/app/dashboard/[rid]/menu/plat/[dishId]/dish-form";
import { getT } from "@/i18n/server";
import { Panel } from "../../../../ui";
import { loadAdminRestaurant } from "../../data";
import { adminRestaurantPath } from "../../../../paths";

export default async function AdminDishPage({ params, searchParams }: { params: Promise<{ ref: string; dishId: string }>; searchParams: Promise<{ categorie?: string }> }) {
  const { ref, dishId } = await params;
  const { categorie } = await searchParams;
  const { supabase, r } = await loadAdminRestaurant(ref);
  const id = r.id;
  const t = (await getT()).admin;
  const { categories, defaultCategory } = await loadDishCategories(supabase, id, categorie);
  const dish = dishId === "nouveau" ? null : await loadDishForEdit(supabase, id, dishId);
  if (dishId !== "nouveau" && !dish) notFound();
  const loc = await getActiveBranch(supabase, id);
  const menu = adminRestaurantPath(r, "/menu");
  return (
    <div className="mx-auto max-w-3xl">
      <Link href={menu} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-ink-muted hover:text-ink"><IconChevronLeft size={16} className="rtl:rotate-180" /> {t.sheet.tabs.menu}</Link>
      <Panel title={dish ? dish.name_fr : t.menu.newDish}>
        <DishForm rid={id} dish={dish} categories={categories} defaultCategory={defaultCategory} translations
          menuHref={menu} dishHrefPrefix={menu} desktop location={loc.multi ? { id: loc.active.id, name: loc.active.name } : null} />
      </Panel>
    </div>
  );
}
