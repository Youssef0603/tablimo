import { loadAdminRestaurant } from "../data";
import { AdminAppearance } from "./admin-appearance";

export default async function AdminAppearancePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { r } = await loadAdminRestaurant(id);
  const locale = (["fr", "en", "ar"] as const).find((l) => l === r.default_locale) ?? "fr";
  return <AdminAppearance rid={id} name={r.name} logo={r.logo_path} cover={r.cover_path} accent={r.accent_color} theme={r.menu_theme as "light" | "dark"} background={r.menu_bg} defaultLocale={locale} />;
}
