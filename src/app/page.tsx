import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { IconCheck, IconQr, IconStar, IconTag, IconWhatsApp } from "@/components/icons";
import { unstable_cache } from "next/cache";
import { site } from "@/config/site";
import { formatFCFA } from "@/lib/format";
import { planFeatures, type PlanInfo } from "@/lib/plans";
import { createAnonClient } from "@/server/db/clients";

export const metadata: Metadata = {
  title: { absolute: `${site.name} — Le menu digital des restaurants d'Abidjan` },
  description: "Votre menu sur le téléphone de vos clients en un scan. Photos, prix en FCFA, menu du jour et commandes WhatsApp. Sans application.",
  alternates: { canonical: "/" },
};

const FEATURES = [
  { icon: IconQr, title: "Un scan, c'est ouvert", text: "Pas d'application, pas de compte. Rapide même en 3G.", tint: "bg-[#e9f0ff] text-[#2453b8]" },
  { icon: IconTag, title: "Prix modifiés en 5 s", text: "Plat épuisé, nouveau prix : changez-le depuis votre téléphone.", tint: "bg-[#fff1e8] text-[#b4501f]" },
  { icon: IconWhatsApp, title: "Commandes WhatsApp", text: "Le client choisit ses plats et vous envoie sa commande.", tint: "bg-[#e3f6ea] text-[#13803f]" },
  { icon: IconStar, title: "Menu du jour en vedette", text: "Votre formule du jour s'affiche en grand, en haut du menu.", tint: "bg-[#fff6db] text-[#8a5a00]" },
];

const DEMOS = [
  { slug: "chez-tantie-awa", name: "Chez Tantie Awa", kind: "Maquis · Marcory" },
  { slug: "le-cedre", name: "Le Cèdre", kind: "Libanais · Zone 4" },
  { slug: "cafe-du-plateau", name: "Café du Plateau", kind: "Café · Plateau" },
];

export const revalidate = 3600;

const getPlans = unstable_cache(async (): Promise<PlanInfo[]> => {
  const { data } = await createAnonClient().from("plans").select("id, name, price_fcfa_monthly, limits, features").eq("active", true).order("sort");
  return (data ?? []).map((p) => ({ id: p.id, name: p.name, price: p.price_fcfa_monthly, limits: p.limits as Record<string, number>, features: p.features as Record<string, boolean> }));
}, ["landing-plans"], { revalidate: 3600, tags: ["plans"] });

export default async function Home() {
  const plans = await getPlans().catch(() => []);
  const from = plans.length ? Math.min(...plans.map((p) => p.price)) : null;
  return (
    <main className="overflow-x-clip">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
        <span className="text-xl font-black tracking-tight">{site.name}<span className="text-brand">.</span></span>
        <Link href="/connexion" className="flex h-10 items-center rounded-full bg-surface-muted px-4 text-sm font-semibold">Se connecter</Link>
      </header>

      <section className="relative mx-auto grid max-w-5xl gap-10 px-5 pt-6 pb-16 md:grid-cols-2 md:items-center md:pt-16">
        <div aria-hidden className="absolute -top-40 -right-40 -z-10 size-[520px] rounded-full bg-[radial-gradient(circle,#ffd9c7_0%,transparent_65%)] opacity-80" />
        <div className="flex flex-col gap-6">
          <span className="w-fit rounded-full bg-surface-muted px-3 py-1 text-sm font-semibold">🇨🇮 Fait pour Abidjan</span>
          <h1 className="text-[42px] leading-[1.02] font-black tracking-[-0.035em] text-balance md:text-6xl">
            Le menu qui donne <span className="text-brand">faim</span>, en un scan.
          </h1>
          <p className="text-lg text-ink-muted">Photos, prix en FCFA, menu du jour et commandes WhatsApp. Pour les maquis, restaurants, cafés et lounges. Sans application pour vos clients.</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/connexion?next=%2Fdashboard%2Fnouveau" className="flex h-14 items-center justify-center rounded-full bg-ink px-7 text-[17px] font-bold text-canvas">Créer mon menu</Link>
            <Link href="/chez-tantie-awa" className="flex h-14 items-center justify-center rounded-full bg-surface-muted px-7 text-[17px] font-bold">Voir un exemple</Link>
          </div>
          <p className="text-sm text-ink-muted">Prêt en 10 minutes · {from ? `Dès ${formatFCFA(from)}/mois · ` : ""}Paiement Wave ou Orange Money</p>
        </div>
        <div className="relative mx-auto w-[280px] md:w-[320px]">
          <div className="overflow-hidden rounded-[44px] border-[10px] border-[#0e0e10] bg-[#0e0e10] shadow-[0_40px_80px_-20px_rgb(0_0_0/0.35)]">
            <Image src="/landing/menu-preview.webp" alt="Aperçu d'un menu Tablimo sur téléphone" width={720} height={1560} priority className="h-auto w-full" />
          </div>
          <div className="absolute -bottom-5 -left-8 flex items-center gap-2 rounded-full bg-surface px-4 py-3 shadow-raised">
            <span className="grid size-8 place-items-center rounded-full bg-[#e3f6ea] text-[#13803f]"><IconWhatsApp size={18} /></span>
            <span className="text-sm font-bold">Nouvelle commande</span>
          </div>
        </div>
      </section>

      <section aria-labelledby="features" className="mx-auto max-w-5xl px-5 py-10">
        <h2 id="features" className="text-3xl font-black tracking-tight">Tout ce qu&apos;il faut. Rien de compliqué.</h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, text, tint }) => (
            <li key={title} className="flex gap-4 rounded-card bg-surface-muted p-5">
              <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ${tint}`}><Icon size={24} /></span>
              <div><h3 className="text-lg font-bold">{title}</h3><p className="text-[15px] text-ink-muted">{text}</p></div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="demos" className="mx-auto max-w-5xl px-5 py-10">
        <h2 id="demos" className="text-3xl font-black tracking-tight">Essayez-les</h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-3">
          {DEMOS.map((d) => (
            <li key={d.slug}>
              <Link href={`/${d.slug}`} className="group block overflow-hidden rounded-card bg-surface shadow-card">
                <div className="relative aspect-[16/10] overflow-hidden bg-surface-muted">
                  <Image src={`/landing/${d.slug}.webp`} alt="" fill sizes="(min-width: 640px) 33vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>
                <div className="p-4"><p className="font-bold">{d.name}</p><p className="text-sm text-ink-muted">{d.kind}</p></div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="pricing" className="mx-auto max-w-5xl px-5 py-10">
        <h2 id="pricing" className="text-3xl font-black tracking-tight">Des prix simples</h2>
        <p className="mt-2 text-ink-muted">Préparez votre menu, puis activez-le. Sans engagement : payez au mois, par Wave ou Orange Money.</p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {plans.map((p, i) => {
            const highlight = i === plans.length - 1 && plans.length > 1;
            return (
              <li key={p.id} className={highlight ? "rounded-card bg-ink p-6 text-canvas" : "rounded-card bg-surface-muted p-6"}>
                <p className="text-lg font-bold">{p.name}</p>
                <p className="mt-1 text-3xl font-black tabular-nums">{formatFCFA(p.price)}<span className="text-base font-semibold opacity-70"> /mois</span></p>
                <ul className="mt-4 flex flex-col gap-2">
                  {planFeatures(p).map((item) => <li key={item} className="flex items-center gap-2 text-[15px]"><IconCheck size={18} strokeWidth={3} className={highlight ? "text-[#4ade80]" : "text-success"} />{item}</li>)}
                </ul>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mx-auto max-w-5xl px-5 pt-6 pb-16">
        <div className="flex flex-col items-start gap-5 rounded-[28px] bg-brand p-8 text-white md:flex-row md:items-center md:justify-between">
          <p className="text-3xl leading-tight font-black tracking-tight">Votre menu en ligne ce soir.</p>
          <Link href="/connexion?next=%2Fdashboard%2Fnouveau" className="flex h-14 items-center rounded-full bg-white px-7 text-[17px] font-bold text-[#0e0e10]">Créer mon menu</Link>
        </div>
        <p className="mt-10 text-sm text-ink-muted">© {site.name} · Abidjan, Côte d&apos;Ivoire</p>
      </section>
    </main>
  );
}
