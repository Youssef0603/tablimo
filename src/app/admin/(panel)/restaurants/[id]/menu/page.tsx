import { loadEditableMenu } from "@/server/services/menu-admin";
import { loadAdminRestaurant } from "../data";
import { AdminMenu } from "./admin-menu";

export default async function AdminMenuPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await loadAdminRestaurant(id);
  const menu = await loadEditableMenu(supabase, id);
  return <AdminMenu rid={id} menu={menu} />;
}
