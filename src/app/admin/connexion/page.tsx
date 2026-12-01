import type { Metadata } from "next";
import { LanguageSwitch, UiLocaleRoot } from "@/i18n/client";
import { getUiLocale } from "@/i18n/server";
import { dictFor } from "@/i18n";

import { AdminLoginForm } from "./form";
import { Logo } from "@/components/brand/Logo";

export const metadata: Metadata = { title: "Administration", robots: { index: false, follow: false } };

/** The platform owner's private sign-in. Outside the (panel) group, so it needs no session. */
export default async function AdminLoginPage() {
  const locale = await getUiLocale();
  const t = dictFor(locale).admin;
  return (
    <UiLocaleRoot locale={locale}>
    <main className="grid min-h-dvh place-items-center bg-surface-muted px-5 py-8">
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-card bg-surface p-6 shadow-raised">
        <div className="flex flex-col gap-3"><div className="flex items-center justify-between gap-3"><Logo size={34} /><LanguageSwitch className="text-xs" /></div><h1 className="text-lg font-semibold">{t.login.title}</h1></div>
        <AdminLoginForm />
      </div>
    </main>
    </UiLocaleRoot>
  );
}
