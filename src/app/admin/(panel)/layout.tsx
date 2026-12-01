import type { Metadata } from "next";
import Link from "next/link";
import { IconLogout } from "@/components/icons";
import { ToastProvider } from "@/components/ui";
import { site } from "@/config/site";
import { LanguageSwitch, UiLocaleRoot } from "@/i18n/client";
import { getUiLocale } from "@/i18n/server";
import { dictFor } from "@/i18n";
import { requireAdminPage } from "@/server/services/admin";
import { AdminNav } from "./nav";
import { AdminNavMobile, Breadcrumb } from "./nav-extra";
import { Logo } from "@/components/brand/Logo";

export const metadata: Metadata = { title: "Administration", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await requireAdminPage();
  const locale = await getUiLocale();
  const t = dictFor(locale).admin;
  const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
  const name = profile?.full_name || (user.email ?? "").split("@")[0] || "Admin";
  const initials = name.split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
  const signOut = (
    <form action="/auth/signout?next=/admin/connexion" method="post">
      <button aria-label={t.signOut} title={t.signOut} className="grid size-9 place-items-center rounded-lg text-ink-muted hover:bg-surface-muted hover:text-ink"><IconLogout size={18} /></button>
    </form>
  );
  return (
    <UiLocaleRoot locale={locale}>
    <ToastProvider>
      <div className="min-h-dvh bg-[#f5f6f8] lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-dvh flex-col bg-[#141518] text-white lg:flex">
          <Link href="/admin" className="flex h-16 items-center gap-2.5 border-b border-white/10 px-5">
            <Logo size={30} tone="light" label="Admin" />
          </Link>
          <div className="flex-1 overflow-y-auto px-4 py-6"><AdminNav /></div>
          <p className="flex items-center gap-2 border-t border-white/10 px-5 py-4 text-xs text-white/50"><span aria-hidden className="size-2 rounded-full bg-[#22c55e]" /> {site.domain}</p>
        </aside>

        <div className="min-w-0">
          <div className="bg-[#141518] px-4 py-2.5 text-white lg:hidden">
            <div className="mb-2 flex items-center justify-between"><Logo size={26} tone="light" label="Admin" /><LanguageSwitch className="scale-90 bg-white/10 [&_button]:text-white/70 [&_button[aria-pressed=true]]:text-ink" /></div>
            <AdminNavMobile />
          </div>
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-line bg-surface px-4 md:px-8">
            <Breadcrumb />
            <div className="flex items-center gap-3">
              <LanguageSwitch className="hidden md:inline-flex" />
              <div className="flex items-center gap-2.5 border-s border-line ps-4">
                <span aria-hidden className="grid size-9 place-items-center rounded-full bg-brand-ink text-xs font-semibold text-white">{initials}</span>
                <div className="hidden leading-tight sm:block"><p className="text-sm font-semibold">{name}</p><p className="text-xs text-ink-muted">{t.role}</p></div>
              </div>
              {signOut}
            </div>
          </header>
          <main className="admin-ui mx-auto w-full max-w-[1400px] px-4 py-7 md:px-8">{children}</main>
        </div>
      </div>
    </ToastProvider>
    </UiLocaleRoot>
  );
}
