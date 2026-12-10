import { QrTools } from "@/app/dashboard/[rid]/qr/qr-tools";
import { site } from "@/config/site";
import { getActiveBranch, loadQrForBranch } from "@/server/services/branches";
import { loadAdminRestaurant } from "../data";
import { adminRestaurantPath } from "../../../paths";

export default async function AdminQrPage({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ etablissement?: string }> }) {
  const { ref } = await params;
  const { etablissement } = await searchParams;
  const { supabase, r } = await loadAdminRestaurant(ref);
  const loc = await getActiveBranch(supabase, r.id);
  const qr = await loadQrForBranch(supabase, r.id, r.slug, etablissement ?? loc.active?.slug);
  const plan = r.plan as { features?: { table_qr?: boolean } } | null;
  return (
    <QrTools key={qr.branch?.slug ?? ""} rid={r.id} restaurant={{ name: r.name, slug: r.slug, accent: r.accent_color, logo: r.logo_path, whatsapp: Boolean(r.whatsapp), published: r.published }}
      menuUrl={`${site.url}${qr.path}`} displayUrl={`${site.domain}${qr.path}`} tables={qr.tables} tableQrEnabled={Boolean(plan?.features?.table_qr)} canManageTables desktop
      branch={qr.branch} branchHref={adminRestaurantPath(r, "/qr")} />
  );
}
