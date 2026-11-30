import type { Metadata } from "next";

import { AdminLoginForm } from "./form";
import { Logo } from "@/components/brand/Logo";

export const metadata: Metadata = { title: "Administration", robots: { index: false, follow: false } };

/** The platform owner's private sign-in. Outside the (panel) group, so it needs no session. */
export default function AdminLoginPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-surface-muted px-5 py-8">
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-card bg-surface p-6 shadow-raised">
        <div className="flex flex-col gap-3"><Logo size={34} /><h1 className="text-lg font-semibold">Espace administrateur</h1></div>
        <AdminLoginForm />
      </div>
    </main>
  );
}
