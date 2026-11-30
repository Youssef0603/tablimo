import type { Metadata } from "next";
import { site } from "@/config/site";
import { AdminLoginForm } from "./form";

export const metadata: Metadata = { title: "Administration", robots: { index: false, follow: false } };

/** The platform owner's private sign-in. Outside the (panel) group, so it needs no session. */
export default function AdminLoginPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-surface-muted px-5 py-8">
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-card bg-surface p-6 shadow-raised">
        <h1 className="text-2xl font-extrabold">{site.name} · Admin</h1>
        <AdminLoginForm />
      </div>
    </main>
  );
}
