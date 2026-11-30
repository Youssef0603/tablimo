import { loadEditableMenu } from "@/server/services/menu-admin";
import { loadAdminRestaurant } from "../data";
import { adminRestaurantPath } from "../../../paths";
import { AdminMenu } from "./admin-menu";

export default async function AdminMenuPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const { supabase, r } = await loadAdminRestaurant(ref);
  const id = r.id;
  const menu = await loadEditableMenu(supabase, id);
  return <AdminMenu rid={id} base={adminRestaurantPath(r, "/menu")} menu={menu} />;
}
