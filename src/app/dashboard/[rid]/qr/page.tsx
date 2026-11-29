import { PageHeader } from "@/components/dashboard/PageHeader";
import { site } from "@/config/site";
import { atLeast, getRestaurantContext } from "@/server/services/restaurant-context";
import { QrTools } from "./qr-tools";

export default async function QrPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { supabase, restaurant: r, role } = await getRestaurantContext(rid);
  const { data: tables } = await supabase.from("table_codes").select("id, label, zone").eq("restaurant_id", rid).order("created_at");
  const plan = r.plan as { features?: { table_qr?: boolean }; limits?: { max_table_codes?: number } } | null;
  return (
    <>
      <PageHeader title="QR codes" back={`/dashboard/${rid}/reglages`} subtitle="Imprimez-les et posez-les sur vos tables." />
      <QrTools
        rid={rid}
        restaurant={{ name: r.name, slug: r.slug, accent: r.accent_color, logo: r.logo_path, whatsapp: Boolean(r.whatsapp), published: r.published }}
        menuUrl={`${site.url}/${r.slug}`}
        displayUrl={`${site.domain}/${r.slug}`}
        tables={tables ?? []}
        tableQrEnabled={Boolean(plan?.features?.table_qr)}
        canManageTables={atLeast(role, "manager")}
      />
    </>
  );
}
