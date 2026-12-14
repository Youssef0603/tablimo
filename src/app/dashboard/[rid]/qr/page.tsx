import { PageHeader } from "@/components/dashboard/PageHeader";
import { site } from "@/config/site";
import { getT } from "@/i18n/server";
import { getActiveBranch, loadQrForBranch } from "@/server/services/branches";
import { atLeast, getRestaurantContext } from "@/server/services/restaurant-context";
import { QrTools } from "./qr-tools";

export default async function QrPage({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Promise<{ etablissement?: string }> }) {
  const { rid: ref } = await params;
  const { etablissement } = await searchParams;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const [{ supabase, restaurant: r, role }, t] = await Promise.all([getRestaurantContext(rid), getT()]);
  // The location picked at the top of the panel (a link with ?etablissement= still works).
  const loc = await getActiveBranch(supabase, rid);
  const qr = await loadQrForBranch(supabase, rid, r.slug, etablissement ?? loc.active?.slug);
  const plan = r.plan as { features?: { table_qr?: boolean }; limits?: { max_table_codes?: number } } | null;
  return (
    <>
      <PageHeader title={loc.multi && qr.branch ? `${t.settings.qr.title} · ${qr.branch.name}` : t.settings.qr.title} back={`${dash}/reglages`} subtitle={t.settings.qr.subtitle} />
      <QrTools
        key={qr.branch?.slug ?? ""}
        rid={rid}
        restaurant={{ name: r.name, slug: r.slug, accent: r.accent_color, logo: r.logo_path, whatsapp: Boolean(r.whatsapp), published: r.published }}
        menuUrl={`${site.url}${qr.path}`}
        displayUrl={`${site.domain}${qr.path}`}
        tables={qr.tables}
        tableQrEnabled={Boolean(plan?.features?.table_qr)}
        canManageTables={atLeast(role, "manager")}
        branch={qr.branch} branchHref={`${dash}/qr`}
      />
    </>
  );
}
