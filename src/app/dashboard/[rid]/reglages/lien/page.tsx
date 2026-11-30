import { PageHeader } from "@/components/dashboard/PageHeader";
import { getT } from "@/i18n/server";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { RequireRole } from "../require-role";
import { SlugForm } from "./form";

export default async function LinkPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid: ref } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const [{ restaurant: r, role }, t] = await Promise.all([getRestaurantContext(rid), getT()]);
  return (
    <>
      <PageHeader title={t.settings.link.title} back={`${dash}/reglages`} />
      <RequireRole role={role} min="manager"><SlugForm rid={rid} slug={r.slug} /></RequireRole>
    </>
  );
}
