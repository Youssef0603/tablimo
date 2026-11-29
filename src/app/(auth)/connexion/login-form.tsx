"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { IconWhatsApp } from "@/components/icons";
import { Button, Input, Tabs } from "@/components/ui";
import { SUPPORT_WHATSAPP } from "@/config/site";
import { MIN_PASSWORD, resolveLogin } from "@/lib/auth-identity";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { whatsappUrl } from "@/lib/whatsapp";

type Mode = "signin" | "signup";
type Method = "phone" | "email";

export function LoginForm({ next, initialMode }: { next: string; initialMode: Mode }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [method, setMethod] = useState<Method>("phone");
  const [name, setName] = useState("");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [forgot, setForgot] = useState(false);
  // Until React is interactive (slow 3G), keep submit disabled so the form can't post natively.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const id = resolveLogin(login);
    if (!id || (method === "phone" && id.phone === null)) {
      setError(method === "phone" ? "Entrez un numéro ivoirien à 10 chiffres (ex. 07 07 12 34 56)." : "Adresse e-mail invalide.");
      return;
    }
    if (password.length < (mode === "signup" ? MIN_PASSWORD : 1)) {
      setError(`Le mot de passe doit faire au moins ${MIN_PASSWORD} caractères.`);
      return;
    }
    if (mode === "signup" && name.trim().length < 2) { setError("Indiquez votre nom."); return; }
    setLoading(true);
    const sb = supabaseBrowser();
    const res = mode === "signin"
      ? await sb.auth.signInWithPassword({ email: id.email, password })
      : await sb.auth.signUp({ email: id.email, password, options: { data: { full_name: name.trim(), phone: id.phone ?? undefined } } });
    setLoading(false);
    if (res.error) {
      const m = res.error.message.toLowerCase();
      if (m.includes("already registered") || m.includes("already been registered")) setError(method === "phone" ? "Ce numéro a déjà un compte. Connectez-vous." : "Cet e-mail a déjà un compte. Connectez-vous.");
      else if (m.includes("invalid login")) setError(method === "phone" ? "Numéro ou mot de passe incorrect." : "E-mail ou mot de passe incorrect.");
      else if (res.error.status === 429) setError("Trop de tentatives. Patientez une minute.");
      else if (m.includes("password")) setError(`Mot de passe trop faible : au moins ${MIN_PASSWORD} caractères.`);
      else setError("Connexion impossible. Vérifiez votre internet et réessayez.");
      return;
    }
    if (!res.data.session) { setError("Compte créé. Connectez-vous."); setMode("signin"); return; }
    router.replace(mode === "signup" && next === "/dashboard" ? "/dashboard/nouveau" : next);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-[32px] leading-tight font-black tracking-tight">{mode === "signin" ? "Bon retour 👋" : "Créez votre compte"}</h1>
        <p className="text-base text-ink-muted">{mode === "signin" ? "Connectez-vous pour gérer votre menu." : "Créez votre menu en 10 minutes, activez-le dès 5 000 FCFA/mois."}</p>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-4" noValidate data-ready={ready || undefined}>
        <Tabs label="Se connecter avec" value={method} onChange={(m) => { setMethod(m as Method); setLogin(""); setError(null); }}
          items={[{ id: "phone", label: "Téléphone" }, { id: "email", label: "E-mail" }]} />
        {mode === "signup" && (
          <Input label="Votre nom" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Awa Koné" />
        )}
        {method === "phone" ? (
          <Input key="phone" label="Numéro de téléphone" type="tel" inputMode="tel" autoComplete="tel" placeholder="07 07 12 34 56"
            value={login} onChange={(e) => setLogin(e.target.value)} />
        ) : (
          <Input key="email" label="Adresse e-mail" type="email" inputMode="email" autoComplete="email" placeholder="vous@exemple.ci"
            value={login} onChange={(e) => setLogin(e.target.value)} />
        )}
        <Input
          label="Mot de passe"
          type={showPassword ? "text" : "password"}
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          hint={mode === "signup" ? `Au moins ${MIN_PASSWORD} caractères.` : undefined}
          suffix={undefined}
        />
        <label className="-mt-2 flex min-h-11 items-center gap-2 text-sm text-ink-muted">
          <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} className="size-4 accent-[var(--accent)]" />
          Afficher le mot de passe
        </label>
        {error && <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm font-semibold text-danger">{error}</p>}
        <Button type="submit" size="lg" block loading={loading} disabled={!ready}>
          {mode === "signin" ? "Se connecter" : "Créer mon compte"}
        </Button>
      </form>

      <div className="flex flex-col items-center gap-2 text-[15px]">
        {mode === "signin" ? (
          <p className="text-ink-muted">Pas encore de compte ? <button type="button" onClick={() => { setMode("signup"); setError(null); }} className="min-h-11 font-bold text-ink underline underline-offset-4">Créer un compte</button></p>
        ) : (
          <p className="text-ink-muted">Déjà un compte ? <button type="button" onClick={() => { setMode("signin"); setError(null); }} className="min-h-11 font-bold text-ink underline underline-offset-4">Se connecter</button></p>
        )}
        {mode === "signin" && (
          forgot ? (
            <a href={whatsappUrl(SUPPORT_WHATSAPP, `Bonjour Tablimo, j'ai oublié mon mot de passe. Mon compte : ${login || "…"}`)} target="_blank" rel="noopener noreferrer"
              className="mt-1 flex h-12 items-center gap-2 rounded-full bg-whatsapp px-5 font-bold text-white">
              <IconWhatsApp size={20} /> Demander un nouveau mot de passe
            </a>
          ) : (
            <button type="button" onClick={() => setForgot(true)} className="min-h-11 font-semibold text-ink-muted">Mot de passe oublié ?</button>
          )
        )}
      </div>
    </div>
  );
}
