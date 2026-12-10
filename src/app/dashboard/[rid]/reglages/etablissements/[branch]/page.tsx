import { notFound } from "next/navigation";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { BranchDetail } from "@/components/dashboard/branches/BranchDetail";
import { site } from "@/config/site";
import { branchMenuPath } from "@/lib/branch-menu";
import { loadBranchPage } from "@/server/services/branches";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { RequireRole } from "../../require-role";

export default async function BranchPage({ params }: { params: Promise<{ rid: string; branch: string }> }) {
  const { rid: ref, branch: slug } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const { supabase, role, restaurant: r } = await getRestaurantContext(rid);
  const data = await loadBranchPage(supabase, rid, decodeURIComponent(slug));
  if (!data) notFound();
  const path = branchMenuPath(r.slug, data.branch);
  const list = `${dash}/reglages/etablissements`;
  return (
    <>
      <PageHeader title={data.branch.name} back={list} />
      <RequireRole role={role} min="manager">
        <BranchDetail rid={rid} data={data} links={{
          list, mainInfo: `${dash}/reglages/infos`, mainHours: `${dash}/reglages/horaires`,
          qr: `${dash}/qr?etablissement=${data.branch.slug}`, menuUrl: `${site.url}${path}`, menuDisplay: `${site.domain}${path}`,
        }} />
      </RequireRole>
    </>
  );
}
