"use client";
import { useState } from "react";
import { IconCheck, IconWhatsApp } from "@/components/icons";
import { Tabs } from "@/components/ui";
import { PAYMENT, SUPPORT_WHATSAPP } from "@/config/site";
import { formatCIPhone, formatFCFA } from "@/lib/format";
import { planFeatures as features, type PlanInfo } from "@/lib/plans";
import { whatsappUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/cn";

type Plan = PlanInfo;

export function SubscribePanel({ restaurant, menuUrl, plans }: { restaurant: { name: string; slug: string; planId: string }; menuUrl: string; plans: Plan[] }) {
  const [planId, setPlanId] = useState(restaurant.planId && plans.some((p) => p.id === restaurant.planId) ? restaurant.planId : plans[0]?.id);
  const [months, setMonths] = useState("1");
  const plan = plans.find((p) => p.id === planId) ?? plans[0];
  if (!plan) return null;
  const total = plan.price * Number(months);
  const ref = restaurant.slug.toUpperCase().slice(0, 20);
  const message = `Bonjour Tablimo, je viens de payer ${formatFCFA(total).replace(/ /g, " ")} pour la formule ${plan.name} (${months} mois) — ${restaurant.name} (${menuUrl}). Référence : ${ref}`;

  return (
    <div className="flex flex-col gap-5 pb-8">
      <ul className="flex flex-col gap-3" role="radiogroup" aria-label="Formules">
        {plans.map((p) => {
          const on = p.id === plan.id;
          return (
            <li key={p.id}>
              <button type="button" role="radio" aria-checked={on} onClick={() => setPlanId(p.id)}
                className={cn("w-full rounded-card p-5 text-start transition-colors", on ? "bg-ink text-canvas" : "bg-surface shadow-card")}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-lg font-extrabold">{p.name}</span>
                  <span className="text-lg font-extrabold tabular-nums">{formatFCFA(p.price)}<span className="text-sm font-medium opacity-70"> /mois</span></span>
                </div>
                <ul className="mt-3 flex flex-col gap-1.5">
                  {features(p).map((f) => (
                    <li key={f} className="flex items-center gap-2 text-[15px]"><IconCheck size={16} strokeWidth={3} className={on ? "text-[#4ade80]" : "text-success"} />{f}</li>
                  ))}
                </ul>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">Durée</p>
        <Tabs label="Durée" value={months} onChange={setMonths} items={[{ id: "1", label: "1 mois" }, { id: "3", label: "3 mois" }, { id: "6", label: "6 mois" }, { id: "12", label: "1 an" }]} />
      </div>

      <div className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-card">
        <div className="flex items-baseline justify-between">
          <span className="text-ink-muted">À payer</span>
          <span className="text-3xl font-black tabular-nums">{formatFCFA(total)}</span>
        </div>
        <ol className="flex flex-col gap-3 text-[15px]">
          <li className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-muted text-sm font-bold">1</span>
            <span>Envoyez <strong>{formatFCFA(total)}</strong> par <strong>Wave</strong> au <strong className="tabular-nums">{formatCIPhone(PAYMENT.wave)}</strong> ou par <strong>Orange Money</strong> au <strong className="tabular-nums">{formatCIPhone(PAYMENT.orangeMoney)}</strong>.</span></li>
          <li className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-muted text-sm font-bold">2</span>
            <span>Indiquez la référence <strong className="rounded bg-surface-muted px-1.5 font-mono whitespace-nowrap">{ref}</strong>.</span></li>
          <li className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-muted text-sm font-bold">3</span>
            <span>Prévenez-nous sur WhatsApp : votre abonnement est activé dans la journée.</span></li>
        </ol>
        <a href={whatsappUrl(SUPPORT_WHATSAPP, message)} target="_blank" rel="noopener noreferrer"
          className="flex h-14 items-center justify-center gap-2 rounded-full bg-whatsapp text-base font-bold text-white">
          <IconWhatsApp size={22} /> J&apos;ai payé — prévenir Tablimo
        </a>
      </div>
    </div>
  );
}
