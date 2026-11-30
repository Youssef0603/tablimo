"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { IconWhatsApp } from "@/components/icons";
import { Button, Input, Tabs } from "@/components/ui";
import { SUPPORT_WHATSAPP } from "@/config/site";
import { resolveLogin } from "@/lib/auth-identity";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { useT } from "@/i18n/client";
import { whatsappUrl } from "@/lib/whatsapp";

type Method = "phone" | "email";

export function LoginForm({ next, requestHref }: { next: string; requestHref: string }) {
  const router = useRouter();
  const t = useT();
  const a = t.auth;
  const [method, setMethod] = useState<Method>("phone");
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
    if (!password) { setError(a.errPassword); return; }
    setLoading(true);
    const res = await supabaseBrowser().auth.signInWithPassword({ email: id.email, password });
    setLoading(false);
    if (res.error) {
      const m = res.error.message.toLowerCase();
      if (m.includes("invalid login")) setError(method === "phone" ? a.errPhoneWrong : a.errEmailWrong);
      else if (res.error.status === 429) setError(a.errTooMany);
      else setError(a.errNetwork);
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-[32px] leading-tight font-black tracking-tight">{a.welcomeBack}</h1>
        <p className="text-base text-ink-muted">{a.signinSubtitle}</p>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-4" noValidate data-ready={ready || undefined}>
        <Tabs label={a.method} value={method} onChange={(m) => { setMethod(m as Method); setLogin(""); setError(null); }}
          items={[{ id: "phone", label: a.phoneTab }, { id: "email", label: a.emailTab }]} />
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
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <label className="-mt-2 flex min-h-11 items-center gap-2 text-sm text-ink-muted">
          <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} className="size-4 accent-[var(--accent)]" />
          {a.showPassword}
        </label>
        {error && <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm font-semibold text-danger">{error}</p>}
        <Button type="submit" size="lg" block loading={loading} disabled={!ready}>
          {a.signIn}
        </Button>
      </form>

      <div className="flex flex-col items-center gap-2 text-[15px]">
        <p className="text-ink-muted">{a.noAccount} <Link href={requestHref} className="inline-flex min-h-11 items-center font-bold text-ink underline underline-offset-4">{a.requestMenu}</Link></p>
        {forgot ? (
            <a href={whatsappUrl(SUPPORT_WHATSAPP, a.resetMessage(login || "…"))} target="_blank" rel="noopener noreferrer"
              className="mt-1 flex h-12 items-center gap-2 rounded-full bg-whatsapp px-5 font-bold text-white">
              <IconWhatsApp size={20} /> {a.askReset}
            </a>
        ) : (
          <button type="button" onClick={() => setForgot(true)} className="min-h-11 font-semibold text-ink-muted">{a.forgot}</button>
        )}
      </div>
    </div>
  );
}
