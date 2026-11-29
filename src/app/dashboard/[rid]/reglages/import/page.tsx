import { PageHeader } from "@/components/dashboard/PageHeader";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { ImportForm } from "./form";

export default async function ImportPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { supabase } = await getRestaurantContext(rid);
  const { data } = await supabase.from("menu_imports").select("id, file_path, status, created_at").eq("restaurant_id", rid).order("created_at", { ascending: false });
  return (
    <>
      <PageHeader title="Importer un menu papier" back={`/dashboard/${rid}/reglages`}
        subtitle="Envoyez des photos ou le PDF de votre menu actuel. Notre équipe le saisit pour vous." />
      <ImportForm rid={rid} imports={data ?? []} />
    </>
  );
}
