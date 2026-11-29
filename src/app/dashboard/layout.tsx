import type { Metadata } from "next";
import { ToastProvider } from "@/components/ui";
import { UiLocaleRoot } from "@/i18n/client";
import { getUiLocale } from "@/i18n/server";

export const metadata: Metadata = { title: "Mon espace", robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const locale = await getUiLocale();
  return (
    <UiLocaleRoot locale={locale}>
      <ToastProvider>{children}</ToastProvider>
    </UiLocaleRoot>
  );
}
