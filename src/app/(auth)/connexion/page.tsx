import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/config/site";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; mode?: string }> }) {
  const { next, mode } = await searchParams;
  const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  const signup = mode === "inscription" || safeNext.startsWith("/dashboard/nouveau");
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col px-5 py-8">
      <Link href="/" className="text-xl font-black tracking-tight">{site.name}<span className="text-brand">.</span></Link>
      <div className="flex flex-1 flex-col justify-center gap-8 py-10">
        <LoginForm next={safeNext} initialMode={signup ? "signup" : "signin"} />
      </div>
    </main>
  );
}
