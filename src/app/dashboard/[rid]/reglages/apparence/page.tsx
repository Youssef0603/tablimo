import { PageHeader } from "@/components/dashboard/PageHeader";
import { getT } from "@/i18n/server";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { RequireRole } from "../require-role";
import { AppearanceForm } from "./form";

export default async function AppearancePage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid: ref } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const [{ restaurant: r, role }, t] = await Promise.all([getRestaurantContext(rid), getT()]);
  const locale = (["fr", "en", "ar"] as const).find((l) => l === r.default_locale) ?? "fr";
  return (
    <>
      <PageHeader title={t.settings.appearance.title} back={`${dash}/reglages`} subtitle={t.settings.appearance.subtitle} />
      <RequireRole role={role} min="manager">
        <AppearanceForm rid={rid} logo={r.logo_path} cover={r.cover_path} accent={r.accent_color} name={r.name} theme={r.menu_theme as "light" | "dark"} background={r.menu_bg} defaultLocale={locale} />
      </RequireRole>
    </>
  );
}
