"use client";
import { useState, type FormEvent } from "react";
import { IconWhatsApp, IconX } from "@/components/icons";
import { Button, Card, Input, Tabs, fieldClass, useToast } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { formatCIPhone } from "@/lib/format";
import { changeMemberRole, inviteMember, removeMember, revokeInvitation } from "@/server/actions/team";

type Role = "owner" | "manager" | "editor";
const ROLE: Record<Role, { label: string; hint: string }> = {
  owner: { label: "Propriétaire", hint: "Tout, y compris l'équipe" },
  manager: { label: "Gérant", hint: "Menu, horaires, apparence, QR codes" },
  editor: { label: "Éditeur", hint: "Menu, prix, disponibilité, menu du jour" },
};

export function TeamManager({ rid, restaurantName, meId, baseUrl, members, invites }: {
  rid: string; restaurantName: string; meId: string; baseUrl: string;
  members: { user_id: string; role: Role; profile: { full_name: string | null; email: string | null; phone: string | null } | null }[];
  invites: { id: string; email: string | null; phone: string | null; role: Role; token: string }[];
}) {
  const { run, pending } = useAction();
  const { toast } = useToast();
  const [contact, setContact] = useState("");
  const [role, setRole] = useState<"manager" | "editor">("editor");
  const [lastLink, setLastLink] = useState<string | null>(null);
  const link = (token: string) => `${baseUrl}/invitation/${token}`;
  const waShare = (url: string) => `https://wa.me/?text=${encodeURIComponent(`Rejoignez l'équipe de ${restaurantName} sur Tablimo pour gérer le menu : ${url}`)}`;

  async function invite(e: FormEvent) {
    e.preventDefault();
    const res = await run(() => inviteMember(rid, { contact, role }), { success: "Invitation créée" });
    if (res.ok) { setLastLink(link(res.data.token)); setContact(""); }
  }

  return (
    <div className="flex flex-col gap-5 pb-8">
      <Card className="divide-y divide-line">
        {members.map((m) => {
          const who = m.profile?.full_name || m.profile?.email || (m.profile?.phone ? formatCIPhone(`+${m.profile.phone.replace(/^\+/, "")}`) : "Membre");
          const isMe = m.user_id === meId;
          return (
            <div key={m.user_id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{who}{isMe && " (vous)"}</p>
                <p className="text-sm text-ink-muted">{ROLE[m.role].hint}</p>
              </div>
              <label className="sr-only" htmlFor={`role-${m.user_id}`}>Rôle de {who}</label>
              <select id={`role-${m.user_id}`} value={m.role} disabled={pending}
                onChange={(e) => run(() => changeMemberRole(rid, m.user_id, e.target.value as Role), { success: "Rôle modifié" })}
                className={`${fieldClass} w-36 shrink-0`}>
                {(Object.keys(ROLE) as Role[]).map((r) => <option key={r} value={r}>{ROLE[r].label}</option>)}
              </select>
              {!isMe && (
                <button type="button" aria-label={`Retirer ${who}`} onClick={() => run(() => removeMember(rid, m.user_id), { success: "Membre retiré" })} className="grid size-11 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface-muted"><IconX size={18} /></button>
              )}
            </div>
          );
        })}
      </Card>

      <Card className="flex flex-col gap-4 p-4">
        <h2 className="text-lg font-bold">Inviter quelqu&apos;un</h2>
        <form onSubmit={invite} className="flex flex-col gap-4">
          <Input label="E-mail ou téléphone" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="07 07 12 34 56 ou nom@exemple.ci" hint="La personne se connectera avec cet e-mail ou ce numéro." />
          <Tabs label="Rôle" value={role} onChange={(v) => setRole(v as "manager" | "editor")} items={[{ id: "editor", label: "Éditeur" }, { id: "manager", label: "Gérant" }]} />
          <p className="text-sm text-ink-muted">{ROLE[role].hint}</p>
          <Button type="submit" loading={pending} disabled={!contact.trim()}>Créer l&apos;invitation</Button>
        </form>
        {lastLink && (
          <div className="flex flex-col gap-2 rounded-md bg-success-soft p-3">
            <p className="text-sm font-semibold text-success">Envoyez ce lien à la personne :</p>
            <p className="break-all text-sm">{lastLink}</p>
            <div className="flex gap-2">
              <a href={waShare(lastLink)} target="_blank" rel="noopener noreferrer" className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md bg-[#1a7f43] font-semibold text-white"><IconWhatsApp size={18} /> WhatsApp</a>
              <Button variant="secondary" className="flex-1" onClick={async () => { try { await navigator.clipboard.writeText(lastLink); toast("Lien copié", "success"); } catch {} }}>Copier</Button>
            </div>
          </div>
        )}
      </Card>

      {invites.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-ink-muted">Invitations en attente</h2>
          <Card className="divide-y divide-line">
            {invites.map((i) => (
              <div key={i.id} className="flex items-center gap-2 px-4 py-3">
                <div className="min-w-0 flex-1"><p className="truncate font-semibold">{i.email ?? (i.phone ? formatCIPhone(i.phone) : "")}</p><p className="text-sm text-ink-muted">{ROLE[i.role].label}</p></div>
                <a href={waShare(link(i.token))} target="_blank" rel="noopener noreferrer" aria-label="Renvoyer par WhatsApp" className="grid size-11 place-items-center rounded-full text-[#1a7f43]"><IconWhatsApp /></a>
                <button type="button" aria-label="Annuler l'invitation" onClick={() => run(() => revokeInvitation(rid, i.id), { success: "Invitation annulée" })} className="grid size-11 place-items-center rounded-full text-ink-muted"><IconX size={18} /></button>
              </div>
            ))}
          </Card>
        </section>
      )}
    </div>
  );
}
