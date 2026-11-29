import type { Metadata } from "next";
import { site } from "@/config/site";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-8 px-5 py-12">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-bold uppercase tracking-wider text-brand-ink">{site.name}</p>
        <h1 className="text-2xl font-extrabold">Connexion à votre espace</h1>
        <p className="text-base text-ink-muted">Pas de mot de passe : on vous envoie un code.</p>
      </div>
      <LoginForm next={safeNext} initialError={error ? "Le lien a expiré ou n'est pas valide. Demandez un nouveau code." : null} />
    </main>
  );
}
