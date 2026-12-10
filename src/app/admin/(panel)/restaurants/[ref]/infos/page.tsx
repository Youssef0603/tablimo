import { BranchHours, InfoForm as BranchInfoForm } from "@/components/dashboard/branches/BranchDetail";
import { getT } from "@/i18n/server";
import { getActiveBranch } from "@/server/services/branches";
import { loadAdminRestaurant } from "../data";
import { adminRestaurantPath } from "../../../paths";
import { AdminHours, AdminInfo, AdminSlug } from "./admin-info";

const slots = (rows: { weekday: number; opens_at: string; closes_at: string }[] | null) =>
  (rows ?? []).map((s) => ({ weekday: s.weekday, opens_at: s.opens_at.slice(0, 5), closes_at: s.closes_at.slice(0, 5) }));

export default async function AdminInfoPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const { supabase, r } = await loadAdminRestaurant(ref);
  const id = r.id;
  const [loc, t] = await Promise.all([getActiveBranch(supabase, id), getT()]);
  if (loc.other) {
    // Another location picked at the top: its own details and hours.
    const { data: hours } = await supabase.from("opening_hours").select("weekday, opens_at, closes_at").eq("restaurant_id", id).eq("branch_id", loc.other.id).order("weekday").order("opens_at");
    const main = loc.branches.find((b) => b.is_main);
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">{t.settings.info.title} · {loc.other.name}</h2>
          <BranchInfoForm rid={id} branch={loc.other} links={{ list: adminRestaurantPath(r, "/etablissements"), mainInfo: adminRestaurantPath(r, "/infos"), mainHours: adminRestaurantPath(r, "/infos") }} />
          {main && <p className="text-sm text-ink-muted">{t.settings.branches.restaurantWideNote(main.name)}</p>}
        </section>
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">{t.settings.hours.title} · {loc.other.name}</h2>
          <BranchHours rid={id} branchId={loc.other.id} initial={slots(hours)} />
        </section>
      </div>
    );
  }
  const { data: hours } = await supabase.from("opening_hours").select("weekday, opens_at, closes_at").eq("restaurant_id", id).is("branch_id", null).order("weekday").order("opens_at");
  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <AdminInfo rid={id} initial={{
        name: r.name, tagline_fr: r.tagline_fr ?? "", tagline_en: r.tagline_en ?? "", tagline_ar: r.tagline_ar ?? "", cuisine: r.cuisine ?? "",
        address: r.address ?? "", maps_url: r.maps_url ?? "", phone: r.phone ?? "", whatsapp: r.whatsapp ?? "",
      }} />
      <AdminHours rid={id} initial={slots(hours)} />
      <AdminSlug rid={id} slug={r.slug} />
    </div>
  );
}
