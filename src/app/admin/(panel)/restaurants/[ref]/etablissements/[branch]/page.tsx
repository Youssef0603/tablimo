import Link from "next/link";
import { notFound } from "next/navigation";
import { BranchDetail } from "@/components/dashboard/branches/BranchDetail";
import { IconChevronLeft } from "@/components/icons";
import { site } from "@/config/site";
import { getT } from "@/i18n/server";
import { branchMenuPath } from "@/lib/branch-menu";
import { loadBranchPage } from "@/server/services/branches";
import { loadAdminRestaurant } from "../../data";
import { adminRestaurantPath } from "../../../../paths";

export default async function AdminBranchPage({ params }: { params: Promise<{ ref: string; branch: string }> }) {
  const { ref, branch: slug } = await params;
  const { supabase, r } = await loadAdminRestaurant(ref);
  const t = await getT();
  const data = await loadBranchPage(supabase, r.id, decodeURIComponent(slug));
  if (!data) notFound();
  const list = adminRestaurantPath(r, "/etablissements");
  const path = branchMenuPath(r.slug, data.branch);
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Link href={list} className="inline-flex items-center gap-1 self-start text-sm font-medium text-ink-muted hover:text-ink">
        <IconChevronLeft size={16} /> {t.settings.branches.title}
      </Link>
      <h2 className="text-2xl font-extrabold">{data.branch.name}</h2>
      <BranchDetail rid={r.id} data={data} links={{
        list, mainInfo: adminRestaurantPath(r, "/infos"), mainHours: adminRestaurantPath(r, "/infos"),
        qr: `${adminRestaurantPath(r, "/qr")}?etablissement=${data.branch.slug}`, menuUrl: `${site.url}${path}`, menuDisplay: `${site.domain}${path}`,
      }} />
    </div>
  );
}
