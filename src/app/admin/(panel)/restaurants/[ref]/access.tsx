"use client";
import { useState } from "react";
import { IconWhatsApp } from "@/components/icons";
import { useAction } from "@/components/dashboard/use-action";
import { site } from "@/config/site";
import { isPhoneAuthEmail } from "@/lib/auth-identity";
import { formatCIPhone } from "@/lib/format";
import { whatsappUrl } from "@/lib/whatsapp";
import { resetUserPassword } from "@/server/actions/admin";

export interface OwnerContact { email: string | null; phone: string | null }

/** The message with the owner's sign-in details, to send on WhatsApp or copy. */
export function AccessShare({ restaurant, owner, password, sendTo }: { restaurant: string; owner: OwnerContact; password: string; sendTo: string | null }) {
  const [copied, setCopied] = useState(false);
  const byEmail = Boolean(owner.email) && !isPhoneAuthEmail(owner.email);
  const login = byEmail ? owner.email! : owner.phone ? formatCIPhone(owner.phone) : "";
  const url = `${site.url}/connexion`;
  const message = [
    `Bonjour ! Voici l'accès à votre menu « ${restaurant} » sur ${site.name}.`,
    "",
    `Lien : ${url}`,
    `Choisissez l'onglet : ${byEmail ? "E-mail" : "Téléphone"}`,
    `Identifiant : ${login}`,
    `Mot de passe : ${password}`,
    "",
    "Après connexion, changez votre mot de passe dans Réglages → Mon compte.",
  ].join("\n").replace(/[  ]/g, " ");
  const to = sendTo ?? owner.phone;
  return (
    <div className="flex flex-col gap-2">
      {to && (
        <a href={whatsappUrl(to, message)} target="_blank" rel="noopener noreferrer" className="flex h-10 items-center justify-center gap-2 rounded-lg bg-whatsapp px-4 text-sm font-semibold text-white hover:brightness-95">
          <IconWhatsApp size={20} /> Envoyer sur WhatsApp
        </a>
      )}
      <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(message); setCopied(true); } catch { /* clipboard blocked */ } }}
        className="min-h-10 rounded-lg border border-line px-4 text-sm font-medium hover:bg-surface-muted">{copied ? "Message copié ✓" : "Copier le message"}</button>
      {url.includes("localhost") && <p className="text-xs text-ink-muted">Le lien « localhost » ne fonctionne que sur votre ordinateur. Il sera correct une fois le site en ligne.</p>}
    </div>
  );
}

/** Passwords are never stored in readable form: sending access means creating a new one. */
export function OwnerAccess({ rid, userId, restaurant, owner }: { rid: string; userId: string; restaurant: string; owner: OwnerContact }) {
  const { run, pending } = useAction();
  const [password, setPassword] = useState<string | null>(null);
  if (!password) {
    return (
      <div className="flex flex-col gap-1.5">
        <button type="button" disabled={pending} onClick={async () => { const r = await run(() => resetUserPassword(rid, userId), { refresh: false }); if (r.ok) setPassword(r.data.password); }}
          className="min-h-10 rounded-lg bg-ink px-4 text-sm font-semibold text-canvas hover:opacity-90 disabled:opacity-60">Préparer l&apos;accès à envoyer</button>
        <p className="text-xs text-ink-muted">Crée un nouveau mot de passe : l&apos;ancien ne marchera plus.</p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <p className="rounded-lg bg-success-soft p-3 text-sm">Mot de passe temporaire : <strong className="font-mono">{password}</strong></p>
      <AccessShare restaurant={restaurant} owner={owner} password={password} sendTo={owner.phone} />
    </div>
  );
}
