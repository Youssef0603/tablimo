"use client";
import { useState, type FormEvent } from "react";
import { Button, Card, Input, useToast } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { MIN_PASSWORD } from "@/lib/auth-identity";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { updateMyName } from "@/server/actions/account";

export function AccountForm({ name: initialName }: { name: string }) {
  const { toast } = useToast();
  const { run, pending } = useAction();
  const [name, setName] = useState(initialName);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (pw.length < MIN_PASSWORD) { setError(`Au moins ${MIN_PASSWORD} caractères.`); return; }
    if (pw !== pw2) { setError("Les deux mots de passe ne sont pas identiques."); return; }
    setSaving(true);
    const { error: err } = await supabaseBrowser().auth.updateUser({ password: pw });
    setSaving(false);
    if (err) { setError(/different|same/i.test(err.message) ? "Choisissez un mot de passe différent de l'ancien." : "Impossible de changer le mot de passe. Réessayez."); return; }
    setPw(""); setPw2("");
    toast("Mot de passe changé", "success");
  }

  return (
    <div className="flex flex-col gap-4 pb-8">
      <Card className="flex flex-col gap-4 p-4">
        <Input label="Votre nom" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        <Button variant="secondary" loading={pending} disabled={name.trim() === initialName || name.trim().length < 2}
          onClick={() => run(() => updateMyName(name), { success: "Nom enregistré" })}>Enregistrer le nom</Button>
      </Card>
      <Card className="p-4">
        <form onSubmit={changePassword} className="flex flex-col gap-4">
          <h2 className="text-lg font-bold">Changer le mot de passe</h2>
          <Input label="Nouveau mot de passe" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} hint={`Au moins ${MIN_PASSWORD} caractères.`} />
          <Input label="Confirmer le mot de passe" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} error={error} />
          <Button type="submit" loading={saving} disabled={!pw}>Changer le mot de passe</Button>
        </form>
      </Card>
    </div>
  );
}
