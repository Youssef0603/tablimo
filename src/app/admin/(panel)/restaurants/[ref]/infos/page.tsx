import { loadAdminRestaurant } from "../data";
import { AdminHours, AdminInfo, AdminSlug } from "./admin-info";

export default async function AdminInfoPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const { supabase, r } = await loadAdminRestaurant(ref);
  const id = r.id;
  const { data: hours } = await supabase.from("opening_hours").select("weekday, opens_at, closes_at").eq("restaurant_id", id).is("branch_id", null).order("weekday").order("opens_at");
  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <AdminInfo rid={id} initial={{
        name: r.name, tagline_fr: r.tagline_fr ?? "", tagline_en: r.tagline_en ?? "", tagline_ar: r.tagline_ar ?? "", cuisine: r.cuisine ?? "",
        address: r.address ?? "", maps_url: r.maps_url ?? "", phone: r.phone ?? "", whatsapp: r.whatsapp ?? "",
      }} />
      <AdminHours rid={id} initial={(hours ?? []).map((s) => ({ weekday: s.weekday, opens_at: s.opens_at.slice(0, 5), closes_at: s.closes_at.slice(0, 5) }))} />
      <AdminSlug rid={id} slug={r.slug} />
    </div>
  );
}
