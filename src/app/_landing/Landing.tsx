import Image from "next/image";
import Link from "next/link";
import { unstable_cache } from "next/cache";
import { IconCheck, IconQr, IconStar, IconTag, IconWhatsApp } from "@/components/icons";
import { site, type UiLocale } from "@/config/site";
import { formatFCFA } from "@/lib/format";
import { planFeatures, type PlanInfo } from "@/lib/plans";
import { createAnonClient } from "@/server/db/clients";
import { RequestForm } from "./RequestForm";

const COPY = {
  fr: {
    signIn: "Se connecter", badge: "🇨🇮 Fait pour Abidjan",
    title: <>Le menu qui donne <span className="text-brand">faim</span>, en un scan.</>,
    lead: "Photos, prix en FCFA, menu du jour et commandes WhatsApp. Pour les maquis, restaurants, cafés et lounges. Sans application pour vos clients.",
    create: "Demander mon menu", example: "Voir un exemple",
    small: (price: string | null, single: boolean) => `Nous créons votre menu · ${price ? `${single ? "" : "Dès "}${price}/mois · ` : ""}Paiement Wave ou Orange Money`,
    previewAlt: "Aperçu d'un menu Tablimo sur téléphone", newOrder: "Nouvelle commande",
    featuresTitle: "Tout ce qu'il faut. Rien de compliqué.",
    features: [
      { title: "Un scan, c'est ouvert", text: "Pas d'application, pas de compte. Rapide même en 3G." },
      { title: "Prix modifiés en 5 s", text: "Plat épuisé, nouveau prix : changez-le depuis votre téléphone." },
      { title: "Commandes WhatsApp", text: "Le client choisit ses plats et vous envoie sa commande." },
      { title: "Menu du jour en vedette", text: "Votre formule du jour s'affiche en grand, en haut du menu." },
    ],
    languages: { title: "Français, English, العربية", text: "Vos clients choisissent leur langue. L'arabe s'affiche de droite à gauche." },
    demosTitle: "Essayez-les",
    demos: ["Maquis · Marcory", "Libanais · Zone 4", "Café · Plateau"],
    pricingTitle: "Un seul prix, tout compris",
    pricingLead: "Sans engagement : payez au mois, par Wave ou Orange Money.",
    perMonth: " /mois",
    ctaTitle: "Parlons de votre menu.",
    ctaText: "Laissez-nous votre nom et celui de votre restaurant. Nous fixons un appel ou un rendez-vous, puis nous créons votre menu.",
    request: { name: "Votre nom", restaurant: "Nom de votre restaurant", send: "Envoyer sur WhatsApp", hint: "WhatsApp s'ouvre avec votre message prêt : appuyez sur Envoyer.", error: "Indiquez votre nom et celui de votre restaurant." },
    footer: "Abidjan, Côte d'Ivoire",
    otherLang: { href: "/ar", label: "العربية" },
    menuLang: "",
  },
  ar: {
    signIn: "تسجيل الدخول", badge: "🇨🇮 صُنع لأبيدجان",
    title: <>قائمة طعام <span className="text-brand">تفتح الشهية</span>، بمسحة واحدة.</>,
    lead: "صور، أسعار بالفرنك الإفريقي، طبق اليوم وطلبات عبر واتساب. للمطاعم والمقاهي والصالات. بدون تطبيق لزبائنك.",
    create: "اطلب قائمتي", example: "شاهد مثالاً",
    small: (price: string | null, single: boolean) => `ننشئ قائمتك لك · ${price ? `${single ? "" : "ابتداءً من "}${price} شهرياً · ` : ""}الدفع عبر Wave أو Orange Money`,
    previewAlt: "معاينة قائمة Tablimo على الهاتف", newOrder: "طلب جديد",
    featuresTitle: "كل ما تحتاجه. بلا تعقيد.",
    features: [
      { title: "مسحة واحدة وتظهر القائمة", text: "بدون تطبيق وبدون حساب. سريعة حتى على شبكة 3G." },
      { title: "تعديل الأسعار في 5 ثوانٍ", text: "طبق نفد أو سعر جديد؟ عدّله من هاتفك فوراً." },
      { title: "طلبات عبر واتساب", text: "يختار الزبون أطباقه ويرسل لك طلبه مباشرة." },
      { title: "طبق اليوم في الواجهة", text: "يظهر عرض اليوم بشكل بارز في أعلى القائمة." },
    ],
    languages: { title: "Français، English، العربية", text: "يختار زبائنك لغتهم. العربية تُعرض من اليمين إلى اليسار." },
    demosTitle: "جرّبها",
    demos: ["ماكي · ماركوري", "لبناني · زون 4", "مقهى · بلاتو"],
    pricingTitle: "سعر واحد، كل شيء مشمول",
    pricingLead: "بدون التزام: ادفع شهرياً عبر Wave أو Orange Money.",
    perMonth: " /شهرياً",
    ctaTitle: "لنتحدث عن قائمتك.",
    ctaText: "اترك لنا اسمك واسم مطعمك. نحدد معك مكالمة أو موعداً، ثم ننشئ قائمتك.",
    request: { name: "اسمك", restaurant: "اسم مطعمك", send: "إرسال عبر واتساب", hint: "يفتح واتساب ورسالتك جاهزة: اضغط على إرسال.", error: "أدخل اسمك واسم مطعمك." },
    footer: "أبيدجان، ساحل العاج",
    otherLang: { href: "/", label: "Français" },
    menuLang: "?lang=ar",
  },
} satisfies Record<UiLocale, unknown>;

const ICONS = [
  { icon: IconQr, tint: "bg-[#e9f0ff] text-[#2453b8]" },
  { icon: IconTag, tint: "bg-[#fff1e8] text-[#b4501f]" },
  { icon: IconWhatsApp, tint: "bg-[#e3f6ea] text-[#13803f]" },
  { icon: IconStar, tint: "bg-[#fff6db] text-[#8a5a00]" },
];
const DEMOS = [
  { slug: "chez-tantie-awa", name: "Chez Tantie Awa" },
  { slug: "le-cedre", name: "Le Cèdre" },
  { slug: "cafe-du-plateau", name: "Café du Plateau" },
];

export const getPlans = unstable_cache(async (): Promise<PlanInfo[]> => {
  const { data } = await createAnonClient().from("plans").select("id, name, price_fcfa_monthly, limits, features").eq("active", true).order("sort");
  return (data ?? []).map((p) => ({ id: p.id, name: p.name, price: p.price_fcfa_monthly, limits: p.limits as Record<string, number>, features: p.features as Record<string, boolean> }));
}, ["landing-plans"], { revalidate: 3600, tags: ["plans"] });

export async function Landing({ locale, features = planFeatures }: { locale: UiLocale; features?: (p: PlanInfo) => string[] }) {
  const c = COPY[locale];
  const plans = await getPlans().catch(() => []);
  const from = plans.length ? formatFCFA(Math.min(...plans.map((p) => p.price))) : null;
  return (
    <main className="overflow-x-clip" dir={locale === "ar" ? "rtl" : "ltr"} lang={locale}>
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-4">
        <span className="text-xl font-black tracking-tight">{site.name}<span className="text-brand">.</span></span>
        <div className="flex items-center gap-2">
          <Link href={c.otherLang.href} lang={locale === "ar" ? "fr" : "ar"} className="flex h-10 items-center rounded-full px-3 text-sm font-semibold text-ink-muted">{c.otherLang.label}</Link>
          <Link href={`/connexion?lang=${locale}`} className="flex h-10 items-center rounded-full bg-surface-muted px-4 text-sm font-semibold">{c.signIn}</Link>
        </div>
      </header>

      <section className="relative mx-auto grid max-w-5xl gap-10 px-5 pt-6 pb-16 md:grid-cols-2 md:items-center md:pt-16">
        <div aria-hidden className="absolute -top-40 -end-40 -z-10 size-[520px] rounded-full bg-[radial-gradient(circle,#ffd9c7_0%,transparent_65%)] opacity-80" />
        <div className="flex flex-col gap-6">
          <span className="w-fit rounded-full bg-surface-muted px-3 py-1 text-sm font-semibold">{c.badge}</span>
          <h1 className="text-[42px] leading-[1.1] font-black tracking-[-0.035em] text-balance md:text-6xl">{c.title}</h1>
          <p className="text-lg text-ink-muted">{c.lead}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <a href="#demande" className="flex h-14 items-center justify-center rounded-full bg-ink px-7 text-[17px] font-bold text-canvas">{c.create}</a>
            <Link href={`/chez-tantie-awa${c.menuLang}`} className="flex h-14 items-center justify-center rounded-full bg-surface-muted px-7 text-[17px] font-bold">{c.example}</Link>
          </div>
          <p className="text-sm text-ink-muted">{c.small(from, plans.length === 1)}</p>
        </div>
        <div className="relative mx-auto w-[280px] md:w-[320px]">
          <div className="overflow-hidden rounded-[44px] border-[10px] border-[#0e0e10] bg-[#0e0e10] shadow-[0_40px_80px_-20px_rgb(0_0_0/0.35)]">
            <Image src={locale === "ar" ? "/landing/menu-preview-ar.webp" : "/landing/menu-preview.webp"} alt={c.previewAlt} width={720} height={1560} priority className="h-auto w-full" />
          </div>
          <div className="absolute -bottom-5 -start-8 flex items-center gap-2 rounded-full bg-surface px-4 py-3 shadow-raised">
            <span className="grid size-8 place-items-center rounded-full bg-[#e3f6ea] text-[#13803f]"><IconWhatsApp size={18} /></span>
            <span className="text-sm font-bold">{c.newOrder}</span>
          </div>
        </div>
      </section>

      <section aria-labelledby="features" className="mx-auto max-w-5xl px-5 py-10">
        <h2 id="features" className="text-3xl font-black tracking-tight">{c.featuresTitle}</h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {c.features.map(({ title, text }, i) => {
            const { icon: Icon, tint } = ICONS[i]!;
            return (
              <li key={title} className="flex gap-4 rounded-card bg-surface-muted p-5">
                <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ${tint}`}><Icon size={24} /></span>
                <div><h3 className="text-lg font-bold">{title}</h3><p className="text-[15px] text-ink-muted">{text}</p></div>
              </li>
            );
          })}
          <li className="flex gap-4 rounded-card bg-surface-muted p-5 sm:col-span-2">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#efe9ff] text-lg font-black text-[#5b3cc4]">ع</span>
            <div><h3 className="text-lg font-bold">{c.languages.title}</h3><p className="text-[15px] text-ink-muted">{c.languages.text}</p></div>
          </li>
        </ul>
      </section>

      <section aria-labelledby="demos" className="mx-auto max-w-5xl px-5 py-10">
        <h2 id="demos" className="text-3xl font-black tracking-tight">{c.demosTitle}</h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-3">
          {DEMOS.map((d, i) => (
            <li key={d.slug}>
              <Link href={`/${d.slug}${c.menuLang}`} className="group block overflow-hidden rounded-card bg-surface shadow-card">
                <div className="relative aspect-[16/10] overflow-hidden bg-surface-muted">
                  <Image src={`/landing/${d.slug}.webp`} alt="" fill sizes="(min-width: 640px) 33vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>
                <div className="p-4"><p className="font-bold">{d.name}</p><p className="text-sm text-ink-muted">{c.demos[i]}</p></div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="pricing" className="mx-auto max-w-5xl px-5 py-10">
        <h2 id="pricing" className="text-3xl font-black tracking-tight">{c.pricingTitle}</h2>
        <p className="mt-2 text-ink-muted">{c.pricingLead}</p>
        <ul className={plans.length === 1 ? "mt-6 grid max-w-md gap-3" : "mt-6 grid gap-3 sm:grid-cols-2"}>
          {plans.map((p, i) => {
            const highlight = i === plans.length - 1;
            return (
              <li key={p.id} className={highlight ? "rounded-card bg-ink p-6 text-canvas" : "rounded-card bg-surface-muted p-6"}>
                <p className="text-lg font-bold">{p.name}</p>
                <p className="mt-1 text-3xl font-black tabular-nums">{formatFCFA(p.price)}<span className="text-base font-semibold opacity-70">{c.perMonth}</span></p>
                <ul className="mt-4 flex flex-col gap-2">
                  {features(p).map((item) => <li key={item} className="flex items-center gap-2 text-[15px]"><IconCheck size={18} strokeWidth={3} className={highlight ? "text-[#4ade80]" : "text-success"} />{item}</li>)}
                </ul>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mx-auto max-w-5xl px-5 pt-6 pb-16">
        <div id="demande" className="grid scroll-mt-4 gap-6 rounded-[28px] bg-brand p-6 text-white md:grid-cols-2 md:items-center md:p-8">
          <div className="flex flex-col gap-3">
            <h2 className="text-3xl leading-tight font-black tracking-tight">{c.ctaTitle}</h2>
            <p className="text-[17px]">{c.ctaText}</p>
          </div>
          <RequestForm copy={c.request} />
        </div>
        <p className="mt-10 text-sm text-ink-muted">© {site.name} · {c.footer}</p>
      </section>
    </main>
  );
}
