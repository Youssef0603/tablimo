import type { Metadata } from "next";
import Link from "next/link";
import { ToastProvider } from "@/components/ui";
import { site } from "@/config/site";
import { requireAdminPage } from "@/server/services/admin";
import { AdminNav } from "./nav";

export const metadata: Metadata = { title: "Administration", robots: { index: false } };

/** Sidebar on desktop, top bar on phones. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage();
  return (
    <ToastProvider>
      <div className="min-h-dvh bg-surface-muted lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="sticky top-0 z-20 flex flex-col gap-3 bg-[#0e0e10] px-3 py-3 text-white lg:h-dvh lg:gap-6 lg:px-4 lg:py-6">
          <div className="flex items-center justify-between gap-2 px-2">
            <Link href="/admin" className="text-lg font-black tracking-tight">{site.name}<span className="text-brand">.</span> <span className="text-sm font-semibold text-white/50">Admin</span></Link>
            <form action="/auth/signout?next=/admin/connexion" method="post" className="lg:hidden">
              <button className="min-h-10 rounded-lg px-3 text-sm font-semibold text-white/70 hover:bg-white/10">Déconnexion</button>
            </form>
          </div>
          <AdminNav />
          <form action="/auth/signout?next=/admin/connexion" method="post" className="mt-auto hidden lg:block">
            <button className="min-h-10 w-full rounded-lg px-3 text-start text-sm font-semibold text-white/65 hover:bg-white/8 hover:text-white">Déconnexion</button>
          </form>
        </aside>
        <main className="admin-ui mx-auto w-full max-w-6xl px-4 py-6 md:px-8 lg:py-10">{children}</main>
      </div>
    </ToastProvider>
  );
}
