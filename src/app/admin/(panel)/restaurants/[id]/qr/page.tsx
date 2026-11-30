import { QrTools } from "@/app/dashboard/[rid]/qr/qr-tools";
import { site } from "@/config/site";
import { loadAdminRestaurant } from "../data";

export default async function AdminQrPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, r } = await loadAdminRestaurant(id);
  const { data: tables } = await supabase.from("table_codes").select("id, label, zone").eq("restaurant_id", id).order("created_at");
  const plan = r.plan as { features?: { table_qr?: boolean } } | null;
  return (
    <QrTools rid={id} restaurant={{ name: r.name, slug: r.slug, accent: r.accent_color, logo: r.logo_path, whatsapp: Boolean(r.whatsapp), published: r.published }}
        menuUrl={`${site.url}/${r.slug}`} displayUrl={`${site.domain}/${r.slug}`} tables={tables ?? []} tableQrEnabled={Boolean(plan?.features?.table_qr)} canManageTables desktop />
  );
}
