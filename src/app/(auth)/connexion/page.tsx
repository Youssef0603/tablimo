import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/config/site";
import { LanguageSwitch, UiLocaleRoot } from "@/i18n/client";
import { getUiLocale } from "@/i18n/server";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; mode?: string }> }) {
  const { next, mode } = await searchParams;
  const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  const signup = mode === "inscription" || safeNext.startsWith("/dashboard/nouveau");
  const locale = await getUiLocale();
  return (
    <UiLocaleRoot locale={locale}>
      <main className="mx-auto flex min-h-dvh max-w-sm flex-col px-5 py-8">
        <div className="flex items-center justify-between gap-3">
          <Link href={locale === "ar" ? "/ar" : "/"} className="text-xl font-black tracking-tight">{site.name}<span className="text-brand">.</span></Link>
          <LanguageSwitch />
        </div>
        <div className="flex flex-1 flex-col justify-center gap-8 py-10">
          <LoginForm next={safeNext} initialMode={signup ? "signup" : "signin"} />
        </div>
      </main>
    </UiLocaleRoot>
  );
}
