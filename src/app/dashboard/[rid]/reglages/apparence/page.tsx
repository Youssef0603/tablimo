import { PageHeader } from "@/components/dashboard/PageHeader";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { RequireRole } from "../require-role";
import { AppearanceForm } from "./form";

export default async function AppearancePage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { restaurant: r, role } = await getRestaurantContext(rid);
  return (
    <>
      <PageHeader title="Apparence" back={`/dashboard/${rid}/reglages`} subtitle="Votre menu prend vos couleurs." />
      <RequireRole role={role} min="manager">
        <AppearanceForm rid={rid} logo={r.logo_path} cover={r.cover_path} accent={r.accent_color} name={r.name} theme={r.menu_theme as "light" | "dark"} />
      </RequireRole>
    </>
  );
}
