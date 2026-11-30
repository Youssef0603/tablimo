"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import { adminLoginEmail } from "@/lib/auth-identity";
import { supabaseBrowser } from "@/lib/supabase/browser";

const WRONG = "Nom d'utilisateur ou mot de passe incorrect.";

export function AdminLoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // Keep submit disabled until React is ready, so the form never posts natively.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null); setLoading(true);
    const sb = supabaseBrowser();
    const { data, error: authError } = await sb.auth.signInWithPassword({ email: adminLoginEmail(username), password });
    if (authError || !data.user) {
      setLoading(false);
      setError(authError?.status === 429 ? "Trop de tentatives. Patientez une minute." : WRONG);
      return;
    }
    // Only platform admins may stay signed in from this page (the database enforces access anyway).
    const { data: admin } = await sb.from("platform_admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
    if (!admin) {
      await sb.auth.signOut();
      setLoading(false);
      setError(WRONG);
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <Input label="Nom d'utilisateur" autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} />
      <Input label="Mot de passe" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm font-semibold text-danger">{error}</p>}
      <Button type="submit" size="lg" block loading={loading} disabled={!ready || !username.trim() || !password}>Se connecter</Button>
    </form>
  );
}
