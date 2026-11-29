import { PageHeader } from "@/components/dashboard/PageHeader";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { RequireRole } from "../require-role";
import { SlugForm } from "./form";

export default async function LinkPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { restaurant: r, role } = await getRestaurantContext(rid);
  return (
    <>
      <PageHeader title="Lien du menu" back={`/dashboard/${rid}/reglages`} />
      <RequireRole role={role} min="manager"><SlugForm rid={rid} slug={r.slug} /></RequireRole>
    </>
  );
}
