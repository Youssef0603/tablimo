import { PageHeader } from "@/components/dashboard/PageHeader";
import { getT } from "@/i18n/server";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { ImportForm } from "./form";

export default async function ImportPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid: ref } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const [{ supabase }, t] = await Promise.all([getRestaurantContext(rid), getT()]);
  const { data } = await supabase.from("menu_imports").select("id, file_path, status, created_at").eq("restaurant_id", rid).order("created_at", { ascending: false });
  return (
    <>
      <PageHeader title={t.settings.import.title} back={`${dash}/reglages`} subtitle={t.settings.import.subtitle} />
      <ImportForm rid={rid} imports={data ?? []} />
    </>
  );
}
