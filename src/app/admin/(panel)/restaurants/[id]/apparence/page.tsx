import { AppearanceForm } from "@/app/dashboard/[rid]/reglages/apparence/form";
import { Panel } from "../../../ui";
import { loadAdminRestaurant } from "../data";

export default async function AdminAppearancePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { r } = await loadAdminRestaurant(id);
  const locale = (["fr", "en", "ar"] as const).find((l) => l === r.default_locale) ?? "fr";
  return (
    <Panel title="Apparence" description="Logo, photo de couverture et couleurs du menu. Un aperçu se met à jour avant d'enregistrer." className="max-w-2xl">
      <AppearanceForm rid={id} logo={r.logo_path} cover={r.cover_path} accent={r.accent_color} name={r.name} theme={r.menu_theme as "light" | "dark"} background={r.menu_bg} defaultLocale={locale} />
    </Panel>
  );
}
