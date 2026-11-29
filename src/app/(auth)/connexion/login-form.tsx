"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button, Input, Tabs } from "@/components/ui";
import { normalizeCIPhone, formatCIPhone } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/browser";

type Method = "email" | "phone";

export function LoginForm({ next, initialError }: { next: string; initialError: string | null }) {
  const router = useRouter();
  const [method, setMethod] = useState<Method>("phone");
  const [step, setStep] = useState<"identify" | "verify">("identify");
  const [value, setValue] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(initialError);
  const [loading, setLoading] = useState(false);
  // Until React is interactive (slow 3G), keep submit disabled so the form can't post natively.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  const target = method === "phone" ? normalizeCIPhone(value) : value.trim().toLowerCase();

  async function send(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!target || (method === "email" && !/^\S+@\S+\.\S+$/.test(target))) {
      setError(method === "phone" ? "Entrez un numéro ivoirien à 10 chiffres (ex. 07 07 12 34 56)." : "Adresse e-mail invalide.");
      return;
    }
    setLoading(true);
    const sb = supabaseBrowser();
    const { error } = method === "phone"
      ? await sb.auth.signInWithOtp({ phone: target })
      : await sb.auth.signInWithOtp({ email: target, options: { emailRedirectTo: next } });
    setLoading(false);
    if (error) {
      setError(error.status === 429 ? "Trop de tentatives. Patientez une minute." : "Impossible d'envoyer le code. Vérifiez votre connexion et réessayez.");
      return;
    }
    setStep("verify");
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const sb = supabaseBrowser();
    const token = code.replace(/\D/g, "");
    const { error } = method === "phone"
      ? await sb.auth.verifyOtp({ phone: target!, token, type: "sms" })
      : await sb.auth.verifyOtp({ email: target!, token, type: "email" });
    setLoading(false);
    if (error) {
      setError("Code incorrect ou expiré.");
      return;
    }
    router.replace(next);
    router.refresh();
  }

  if (step === "verify") {
    return (
      <form onSubmit={verify} className="flex flex-col gap-4" noValidate>
        <p className="text-base text-ink-muted">
          Code envoyé {method === "phone" ? "par SMS au" : "à"}{" "}
          <strong className="text-ink">{method === "phone" ? formatCIPhone(target!) : target}</strong>
        </p>
        <Input
          label="Code à 6 chiffres"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value)}
          error={error}
          className="text-center text-2xl font-bold tracking-[0.4em]"
        />
        <Button type="submit" size="lg" block loading={loading} disabled={code.replace(/\D/g, "").length !== 6}>
          Me connecter
        </Button>
        <Button variant="ghost" onClick={() => { setStep("identify"); setCode(""); setError(null); }}>
          Modifier {method === "phone" ? "le numéro" : "l'e-mail"}
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={send} className="flex flex-col gap-4" noValidate data-ready={ready || undefined}>
      <Tabs
        label="Méthode de connexion"
        value={method}
        onChange={(m) => { setMethod(m as Method); setValue(""); setError(null); }}
        items={[{ id: "phone", label: "Téléphone" }, { id: "email", label: "E-mail" }]}
      />
      {method === "phone" ? (
        <Input
          key="phone"
          label="Numéro de téléphone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="07 07 12 34 56"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          error={error}
          hint="Numéro ivoirien (+225)"
        />
      ) : (
        <Input
          key="email"
          label="Adresse e-mail"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="vous@exemple.ci"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          error={error}
        />
      )}
      <Button type="submit" size="lg" block loading={loading} disabled={!ready}>Recevoir mon code</Button>
    </form>
  );
}
