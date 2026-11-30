import { HoursForm } from "@/app/dashboard/[rid]/reglages/horaires/form";
import { InfoForm } from "@/app/dashboard/[rid]/reglages/infos/form";
import { SlugForm } from "@/app/dashboard/[rid]/reglages/lien/form";
import { Panel } from "../../../ui";
import { loadAdminRestaurant } from "../data";

export default async function AdminInfoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, r } = await loadAdminRestaurant(id);
  const { data: hours } = await supabase.from("opening_hours").select("weekday, opens_at, closes_at").eq("restaurant_id", id).is("branch_id", null).order("weekday").order("opens_at");
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Panel title="Informations" description="Affichées en haut du menu.">
        <InfoForm rid={id} initial={{
          name: r.name, tagline_fr: r.tagline_fr ?? "", tagline_en: r.tagline_en ?? "", tagline_ar: r.tagline_ar ?? "", cuisine: r.cuisine ?? "",
          address: r.address ?? "", maps_url: r.maps_url ?? "", phone: r.phone ?? "", whatsapp: r.whatsapp ?? "",
        }} />
      </Panel>
      <div className="flex flex-col gap-6">
        <Panel title="Horaires d'ouverture" description="Le menu affiche « Ouvert » ou « Fermé » selon ces horaires.">
          <HoursForm rid={id} initial={(hours ?? []).map((s) => ({ weekday: s.weekday, opens_at: s.opens_at.slice(0, 5), closes_at: s.closes_at.slice(0, 5) }))} />
        </Panel>
        <Panel title="Lien du menu"><SlugForm rid={id} slug={r.slug} /></Panel>
      </div>
    </div>
  );
}
