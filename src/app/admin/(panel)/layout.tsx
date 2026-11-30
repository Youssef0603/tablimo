import type { Metadata } from "next";
import Link from "next/link";
import { ToastProvider } from "@/components/ui";
import { site } from "@/config/site";
import { requireAdminPage } from "@/server/services/admin";

export const metadata: Metadata = { title: "Administration", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage();
  return (
    <ToastProvider>
      <div className="min-h-dvh bg-surface-muted">
        <header className="sticky top-0 z-20 border-b border-line bg-ink text-white">
          <div className="mx-auto flex max-w-3xl items-center gap-2 overflow-x-auto px-4 py-2">
            <Link href="/admin" className="me-2 min-h-11 shrink-0 content-center font-extrabold">{site.name} · Admin</Link>
            <nav aria-label="Administration" className="flex gap-1 text-sm font-semibold">
              <Link href="/admin" className="min-h-11 shrink-0 content-center rounded-md px-3 hover:bg-white/10">Restaurants</Link>
              <Link href="/admin/formules" className="min-h-11 shrink-0 content-center rounded-md px-3 hover:bg-white/10">Formules</Link>
              <Link href="/admin/journal" className="min-h-11 shrink-0 content-center rounded-md px-3 hover:bg-white/10">Journal</Link>
            </nav>
            <form action="/auth/signout?next=/admin/connexion" method="post" className="ms-auto shrink-0">
              <button className="min-h-11 rounded-md px-3 text-sm font-semibold text-white/80 hover:bg-white/10">Déconnexion</button>
            </form>
          </div>
        </header>
        <main className="mx-auto max-w-3xl px-4 py-6">{children}</main>
      </div>
    </ToastProvider>
  );
}
