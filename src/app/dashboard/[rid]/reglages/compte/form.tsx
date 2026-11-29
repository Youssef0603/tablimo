"use client";
import { useState, type FormEvent } from "react";
import { Button, Card, Input, useToast } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { useT } from "@/i18n/client";
import { MIN_PASSWORD } from "@/lib/auth-identity";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { updateMyName } from "@/server/actions/account";

export function AccountForm({ name: initialName }: { name: string }) {
  const t = useT();
  const s = t.settings.account;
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
    if (pw.length < MIN_PASSWORD) { setError(t.auth.passwordHint(MIN_PASSWORD)); return; }
    if (pw !== pw2) { setError(s.mismatch); return; }
    setSaving(true);
    const { error: err } = await supabaseBrowser().auth.updateUser({ password: pw });
    setSaving(false);
    if (err) { setError(/different|same/i.test(err.message) ? s.sameAsOld : s.failed); return; }
    setPw(""); setPw2("");
    toast(s.changed, "success");
  }

  return (
    <div className="flex flex-col gap-4 pb-8">
      <Card className="flex flex-col gap-4 p-4">
        <Input label={s.name} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        <Button variant="secondary" loading={pending} disabled={name.trim() === initialName || name.trim().length < 2}
          onClick={() => run(() => updateMyName(name), { success: s.nameSaved })}>{s.saveName}</Button>
      </Card>
      <Card className="p-4">
        <form onSubmit={changePassword} className="flex flex-col gap-4">
          <h2 className="text-lg font-bold">{s.changePassword}</h2>
          <Input label={s.newPassword} type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} hint={t.auth.passwordHint(MIN_PASSWORD)} />
          <Input label={s.confirmPassword} type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} error={error} />
          <Button type="submit" loading={saving} disabled={!pw}>{s.changePassword}</Button>
        </form>
      </Card>
    </div>
  );
}
