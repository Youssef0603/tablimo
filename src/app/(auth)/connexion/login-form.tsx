"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { IconWhatsApp } from "@/components/icons";
import { Button, Input, Tabs } from "@/components/ui";
import { SUPPORT_WHATSAPP } from "@/config/site";
import { MIN_PASSWORD, resolveLogin } from "@/lib/auth-identity";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { useT } from "@/i18n/client";
import { whatsappUrl } from "@/lib/whatsapp";

type Mode = "signin" | "signup";
type Method = "phone" | "email";

export function LoginForm({ next, initialMode }: { next: string; initialMode: Mode }) {
  const router = useRouter();
  const t = useT();
  const a = t.auth;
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
      setError(method === "phone" ? a.errPhone : a.errEmail);
      return;
    }
    if (password.length < (mode === "signup" ? MIN_PASSWORD : 1)) {
      setError(a.errPasswordShort(MIN_PASSWORD));
      return;
    }
    if (mode === "signup" && name.trim().length < 2) { setError(a.errName); return; }
    setLoading(true);
    const sb = supabaseBrowser();
    const res = mode === "signin"
      ? await sb.auth.signInWithPassword({ email: id.email, password })
      : await sb.auth.signUp({ email: id.email, password, options: { data: { full_name: name.trim(), phone: id.phone ?? undefined } } });
    setLoading(false);
    if (res.error) {
      const m = res.error.message.toLowerCase();
      if (m.includes("already registered") || m.includes("already been registered")) setError(method === "phone" ? a.errPhoneTaken : a.errEmailTaken);
      else if (m.includes("invalid login")) setError(method === "phone" ? a.errPhoneWrong : a.errEmailWrong);
      else if (res.error.status === 429) setError(a.errTooMany);
      else if (m.includes("password")) setError(a.errWeak(MIN_PASSWORD));
      else setError(a.errNetwork);
      return;
    }
    if (!res.data.session) { setError(a.created); setMode("signin"); return; }
    router.replace(mode === "signup" && next === "/dashboard" ? "/dashboard/nouveau" : next);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-[32px] leading-tight font-black tracking-tight">{mode === "signin" ? a.welcomeBack : a.createTitle}</h1>
        <p className="text-base text-ink-muted">{mode === "signin" ? a.signinSubtitle : a.signupSubtitle}</p>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-4" noValidate data-ready={ready || undefined}>
        <Tabs label={a.method} value={method} onChange={(m) => { setMethod(m as Method); setLogin(""); setError(null); }}
          items={[{ id: "phone", label: a.phoneTab }, { id: "email", label: a.emailTab }]} />
        {mode === "signup" && (
          <Input label={a.name} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Awa Koné" />
        )}
        {method === "phone" ? (
          <Input key="phone" label={a.phone} type="tel" dir="ltr" inputMode="tel" autoComplete="tel" placeholder="07 07 12 34 56"
            value={login} onChange={(e) => setLogin(e.target.value)} />
        ) : (
          <Input key="email" label={a.email} type="email" dir="ltr" inputMode="email" autoComplete="email" placeholder="vous@exemple.ci"
            value={login} onChange={(e) => setLogin(e.target.value)} />
        )}
        <Input
          label={a.password}
          type={showPassword ? "text" : "password"}
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          hint={mode === "signup" ? a.passwordHint(MIN_PASSWORD) : undefined}
        />
        <label className="-mt-2 flex min-h-11 items-center gap-2 text-sm text-ink-muted">
          <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} className="size-4 accent-[var(--accent)]" />
          {a.showPassword}
        </label>
        {error && <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm font-semibold text-danger">{error}</p>}
        <Button type="submit" size="lg" block loading={loading} disabled={!ready}>
          {mode === "signin" ? a.signIn : a.signUp}
        </Button>
      </form>

      <div className="flex flex-col items-center gap-2 text-[15px]">
        {mode === "signin" ? (
          <p className="text-ink-muted">{a.noAccount} <button type="button" onClick={() => { setMode("signup"); setError(null); }} className="min-h-11 font-bold text-ink underline underline-offset-4">{a.createAccount}</button></p>
        ) : (
          <p className="text-ink-muted">{a.haveAccount} <button type="button" onClick={() => { setMode("signin"); setError(null); }} className="min-h-11 font-bold text-ink underline underline-offset-4">{a.signIn}</button></p>
        )}
        {mode === "signin" && (
          forgot ? (
            <a href={whatsappUrl(SUPPORT_WHATSAPP, a.resetMessage(login || "…"))} target="_blank" rel="noopener noreferrer"
              className="mt-1 flex h-12 items-center gap-2 rounded-full bg-whatsapp px-5 font-bold text-white">
              <IconWhatsApp size={20} /> {a.askReset}
            </a>
          ) : (
            <button type="button" onClick={() => setForgot(true)} className="min-h-11 font-semibold text-ink-muted">{a.forgot}</button>
          )
        )}
      </div>
    </div>
  );
}
