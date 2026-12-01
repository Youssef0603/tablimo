"use client";
import { Fragment, useState, type ReactNode } from "react";
import { IconCheck, IconWhatsApp } from "@/components/icons";
import { Tabs } from "@/components/ui";
import { PAYMENT, SUPPORT_WHATSAPP } from "@/config/site";
import { useT } from "@/i18n/client";
import { formatCIPhone, formatFCFA } from "@/lib/format";
import { freeMonths, periodPrice, planFeatures as features, type PlanInfo } from "@/lib/plans";
import { whatsappUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/cn";

type Plan = PlanInfo;

/** Fills "{name}" placeholders of a translated sentence with rich (bold) values. */
function rich(template: string, parts: Record<string, ReactNode>): ReactNode {
  return template.split(/(\{\w+\})/).map((chunk, i) => {
    const key = /^\{(\w+)\}$/.exec(chunk)?.[1];
    return <Fragment key={i}>{key && key in parts ? parts[key] : chunk}</Fragment>;
  });
}

function PlanSummary({ plan, on, perMonth, yearly, items }: { plan: Plan; on: boolean; perMonth: string; yearly: string | null; items: string[] }) {
  return (
    <>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-lg font-extrabold">{plan.name}</span>
        <span className="text-lg font-extrabold tabular-nums">{formatFCFA(plan.price)}<span className="text-sm font-medium opacity-70">{perMonth}</span></span>
      </div>
      {yearly && <p className="mt-1 text-end text-sm font-semibold opacity-80">{yearly}</p>}
      <ul className="mt-3 flex flex-col gap-1.5">
        {items.map((f) => (
          <li key={f} className="flex items-center gap-2 text-[15px]"><IconCheck size={16} strokeWidth={3} className={on ? "text-[#4ade80]" : "text-success"} />{f}</li>
        ))}
      </ul>
    </>
  );
}

export function SubscribePanel({ restaurant, menuUrl, plans }: { restaurant: { name: string; slug: string; planId: string }; menuUrl: string; plans: Plan[] }) {
  const s = useT().settings.plan;
  const [planId, setPlanId] = useState(restaurant.planId && plans.some((p) => p.id === restaurant.planId) ? restaurant.planId : plans[0]?.id);
  const [months, setMonths] = useState("1");
  const plan = plans.find((p) => p.id === planId) ?? plans[0];
  if (!plan) return null;
  const total = periodPrice(plan, Number(months));
  const yearlyLine = (p: Plan) => (p.yearly ? `${s.orYearly(formatFCFA(p.yearly))}${freeMonths(p) ? ` · ${s.free(freeMonths(p))}` : ""}` : null);
  const saving = months === "12" && plan.yearly ? plan.price * 12 - plan.yearly : 0;
  const ref = restaurant.slug.toUpperCase().slice(0, 20);
  const message = s.message({ amount: formatFCFA(total).replace(/ /g, " "), plan: plan.name, months, duration: s.months[months] ?? months, restaurant: restaurant.name, url: menuUrl, ref });
  const phone = (n: string) => <strong className="tabular-nums whitespace-nowrap" dir="ltr">{formatCIPhone(n)}</strong>;

  return (
    <div className="flex flex-col gap-5 pb-8">
      {plans.length === 1 ? (
        <div className="rounded-card bg-ink p-5 text-canvas"><PlanSummary plan={plan} on perMonth={s.perMonth} yearly={yearlyLine(plan)} items={features(plan, s.features)} /></div>
      ) : (
        <ul className="flex flex-col gap-3" role="radiogroup" aria-label={s.plans}>
          {plans.map((p) => {
            const on = p.id === plan.id;
            return (
              <li key={p.id}>
                <button type="button" role="radio" aria-checked={on} onClick={() => setPlanId(p.id)}
                  className={cn("w-full rounded-card p-5 text-start transition-colors", on ? "bg-ink text-canvas" : "bg-surface shadow-card")}>
                  <PlanSummary plan={p} on={on} perMonth={s.perMonth} yearly={yearlyLine(p)} items={features(p, s.features)} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">{s.duration}</p>
        <Tabs label={s.duration} value={months} onChange={setMonths} items={["1", "3", "6", "12"].map((id) => ({ id, label: s.months[id]! }))} />
      </div>

      <div className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-card">
        <div className="flex items-baseline justify-between">
          <span className="text-ink-muted">{s.toPay}</span>
          <span className="text-end">
            {saving > 0 && <span className="block text-sm text-ink-muted line-through tabular-nums">{formatFCFA(plan.price * 12)}</span>}
            <span className="text-3xl font-black tabular-nums">{formatFCFA(total)}</span>
          </span>
        </div>
        {saving > 0 && <p className="-mt-2 self-end rounded-full bg-success-soft px-3 py-1 text-sm font-semibold text-success">{s.free(freeMonths(plan))}</p>}
        <ol className="flex flex-col gap-3 text-[15px]">
          <li className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-muted text-sm font-bold">1</span>
            <span>{rich(PAYMENT.orangeMoney ? s.step1Om : s.step1, {
              amount: <strong>{formatFCFA(total)}</strong>,
              wave: <strong>Wave</strong>, waveNumber: phone(PAYMENT.wave),
              om: <strong>Orange Money</strong>, omNumber: PAYMENT.orangeMoney ? phone(PAYMENT.orangeMoney) : null,
            })}</span></li>
          <li className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-muted text-sm font-bold">2</span>
            <span>{rich(s.step2, { ref: <strong dir="ltr" className="rounded bg-surface-muted px-1.5 font-mono whitespace-nowrap">{ref}</strong> })}</span></li>
          <li className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-muted text-sm font-bold">3</span>
            <span>{s.step3}</span></li>
        </ol>
        <a href={whatsappUrl(SUPPORT_WHATSAPP, message)} target="_blank" rel="noopener noreferrer"
          className="flex h-14 items-center justify-center gap-2 rounded-full bg-whatsapp text-base font-bold text-white">
          <IconWhatsApp size={22} /> {s.paid}
        </a>
      </div>
    </div>
  );
}
