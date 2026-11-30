"use client";
import { useState, type FormEvent } from "react";
import { IconWhatsApp } from "@/components/icons";
import { Input } from "@/components/ui";
import { SUPPORT_WHATSAPP } from "@/config/site";
import { whatsappUrl } from "@/lib/whatsapp";

export interface RequestCopy { name: string; restaurant: string; send: string; hint: string; error: string }

/**
 * Restaurants don't sign up on their own: they ask on WhatsApp, we arrange a call or a visit,
 * they pay, and we create their menu. Nothing is stored on our side.
 */
export function RequestForm({ copy }: { copy: RequestCopy }) {
  const [name, setName] = useState("");
  const [restaurant, setRestaurant] = useState("");
  const [error, setError] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    const n = name.trim(), r = restaurant.trim();
    if (n.length < 2 || r.length < 2) { setError(true); return; }
    setError(false);
    // In French whatever the page language: it is read by the Tablimo team.
    const message = `Bonjour Tablimo ! Je souhaite un menu digital.\n\nNom : ${n}\nRestaurant : ${r}\n\nPouvons-nous fixer un appel ou un rendez-vous ?`;
    // Same tab: opens the WhatsApp app on phones and can't be blocked as a pop-up.
    window.location.assign(whatsappUrl(SUPPORT_WHATSAPP, message));
  }

  return (
    <form onSubmit={submit} noValidate className="flex w-full flex-col gap-4 rounded-card bg-surface p-5 text-ink">
      <Input label={copy.name} autoComplete="name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
      <Input label={copy.restaurant} autoComplete="organization" maxLength={80} value={restaurant} onChange={(e) => setRestaurant(e.target.value)} />
      {error && <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm font-semibold text-danger">{copy.error}</p>}
      <button type="submit" className="flex h-14 items-center justify-center gap-2 rounded-full bg-whatsapp px-6 text-[17px] font-bold text-white">
        <IconWhatsApp size={20} /> {copy.send}
      </button>
      <p className="text-center text-sm text-ink-muted">{copy.hint}</p>
    </form>
  );
}
