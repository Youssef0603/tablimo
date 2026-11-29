"use client";
import { useState, type FormEvent } from "react";
import { Button, Card, Input, Sheet } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { formatCIPhone } from "@/lib/format";
import { deleteBranch, saveBranch } from "@/server/actions/branches";

type Branch = { id: string; name: string; address: string | null; phone: string | null; is_main: boolean };

export function BranchesEditor({ rid, branches, max }: { rid: string; branches: Branch[]; max: number }) {
  const { run, pending } = useAction();
  const [edit, setEdit] = useState<{ id: string | null; name: string; address: string; phone: string; is_main: boolean } | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!edit) return;
    const res = await run(() => saveBranch(rid, edit.id, edit), { success: "Établissement enregistré" });
    if (res.ok) setEdit(null);
  }
  return (
    <div className="flex flex-col gap-4">
      <Card className="divide-y divide-line">
        {branches.map((b) => (
          <button key={b.id} type="button" onClick={() => setEdit({ id: b.id, name: b.name, address: b.address ?? "", phone: b.phone ? formatCIPhone(b.phone) : "", is_main: b.is_main })}
            className="flex min-h-16 w-full flex-col items-start justify-center px-4 py-2 text-start">
            <span className="font-semibold">{b.name}{b.is_main && <span className="ms-2 rounded-full bg-surface-muted px-2 py-0.5 text-xs text-ink-muted">Principal</span>}</span>
            <span className="text-sm text-ink-muted">{b.address ?? "Adresse non renseignée"}</span>
          </button>
        ))}
      </Card>
      {branches.length < max
        ? <Button variant="secondary" onClick={() => setEdit({ id: null, name: "", address: "", phone: "", is_main: false })}>Ajouter un établissement</Button>
        : <p className="text-sm text-ink-muted">Votre formule permet {max} établissement{max > 1 ? "s" : ""}.{max === 1 && " Passez à Pro pour en ajouter."}</p>}
      <Sheet open={edit !== null} onClose={() => setEdit(null)} title={edit?.id ? "Modifier l'établissement" : "Nouvel établissement"}
        footer={<Button form="branch-form" type="submit" size="lg" block loading={pending}>Enregistrer</Button>}>
        {edit && (
          <form id="branch-form" onSubmit={submit} className="flex flex-col gap-4">
            <Input label="Nom" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="Cocody Riviera" />
            <Input label="Adresse" value={edit.address} onChange={(e) => setEdit({ ...edit, address: e.target.value })} />
            <Input label="Téléphone" type="tel" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} />
            {edit.id && !edit.is_main && (
              <Button variant="ghost-danger" className="self-start" onClick={async () => { const r = await run(() => deleteBranch(rid, edit.id!), { success: "Supprimé" }); if (r.ok) setEdit(null); }}>Supprimer</Button>
            )}
          </form>
        )}
      </Sheet>
    </div>
  );
}
