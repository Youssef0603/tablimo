import Image from "next/image";
import Link from "next/link";
import { unstable_cache } from "next/cache";
import { IconCheck, IconQr, IconStar, IconTag, IconWhatsApp } from "@/components/icons";
import { site, type UiLocale } from "@/config/site";
import { formatFCFA } from "@/lib/format";
import { planFeatures, type PlanInfo } from "@/lib/plans";
import { createAnonClient } from "@/server/db/clients";
import { RequestForm } from "./RequestForm";
import { Logo } from "@/components/brand/Logo";

const COPY = {
  fr: {
    badge: "🇨🇮 Fait pour Abidjan",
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
    stepsTitle: "Comment ça marche",
    steps: [
      { title: "Écrivez-nous", text: "Votre nom et celui de votre restaurant, envoyés sur WhatsApp." },
      { title: "On se parle", text: "Un appel ou un rendez-vous pour voir votre menu et régler l'abonnement." },
      { title: "Votre menu est prêt", text: "Nous le créons. Vous posez vos QR codes sur les tables." },
    ],
    demosTitle: "Essayez-les",
    demos: ["Maquis · Marcory", "Libanais · Zone 4", "Café · Plateau"],
    pricingTitle: "Un seul prix, tout compris",
    pricingLead: "Sans engagement : payez au mois, par Wave ou Orange Money.",
    perMonth: "par mois",
    ctaTitle: "Parlons de votre menu.",
    ctaText: "Laissez-nous votre nom et celui de votre restaurant. Nous fixons un appel ou un rendez-vous, puis nous créons votre menu.",
    request: { name: "Votre nom", restaurant: "Nom de votre restaurant", send: "Envoyer sur WhatsApp", hint: "WhatsApp s'ouvre avec votre message prêt : appuyez sur Envoyer.", error: "Indiquez votre nom et celui de votre restaurant." },
    footer: "Abidjan, Côte d'Ivoire",
    menuLang: "",
  },
  en: {
    badge: "🇨🇮 Made for Abidjan",
    title: <>The menu that makes people <span className="text-brand">hungry</span>, in one scan.</>,
    lead: "Photos, prices in FCFA, menu of the day and WhatsApp orders. For maquis, restaurants, cafés and lounges. No app for your customers.",
    create: "Request my menu", example: "See an example",
    small: (price: string | null, single: boolean) => `We build your menu · ${price ? `${single ? "" : "From "}${price}/month · ` : ""}Pay with Wave or Orange Money`,
    previewAlt: "Preview of a Tablimo menu on a phone", newOrder: "New order",
    featuresTitle: "Everything you need. Nothing complicated.",
    features: [
      { title: "One scan, it's open", text: "No app, no account. Fast even on 3G." },
      { title: "Prices changed in 5 s", text: "Dish sold out, new price: change it from your phone." },
      { title: "WhatsApp orders", text: "Customers pick their dishes and send you their order." },
      { title: "Menu of the day up front", text: "Today's special is shown big, at the top of the menu." },
    ],
    languages: { title: "Français, English, العربية", text: "Your customers choose their language. Arabic reads right to left." },
    stepsTitle: "How it works",
    steps: [
      { title: "Message us", text: "Your name and your restaurant's name, sent on WhatsApp." },
      { title: "We talk", text: "A call or a meeting to go over your menu and set up the subscription." },
      { title: "Your menu is ready", text: "We build it. You put your QR codes on the tables." },
    ],
    demosTitle: "Try them",
    demos: ["Maquis · Marcory", "Lebanese · Zone 4", "Café · Plateau"],
    pricingTitle: "One price, everything included",
    pricingLead: "No commitment: pay monthly with Wave or Orange Money.",
    perMonth: "per month",
    ctaTitle: "Let's talk about your menu.",
    ctaText: "Leave us your name and your restaurant's name. We'll set up a call or a meeting, then build your menu.",
    request: { name: "Your name", restaurant: "Restaurant name", send: "Send on WhatsApp", hint: "WhatsApp opens with your message ready: just press Send.", error: "Please enter your name and your restaurant's name." },
    footer: "Abidjan, Côte d'Ivoire",
    menuLang: "?lang=en",
  },
  ar: {
    badge: "🇨🇮 صُنع لأبيدجان",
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
    stepsTitle: "كيف تعمل الخدمة",
    steps: [
      { title: "راسلنا", text: "أرسل اسمك واسم مطعمك عبر واتساب." },
      { title: "نتحدث", text: "مكالمة أو موعد للاطلاع على قائمتك ودفع الاشتراك." },
      { title: "قائمتك جاهزة", text: "ننشئها لك، وتضع رموز QR على الطاولات." },
    ],
    demosTitle: "جرّبها",
    demos: ["ماكي · ماركوري", "لبناني · زون 4", "مقهى · بلاتو"],
    pricingTitle: "سعر واحد، كل شيء مشمول",
    pricingLead: "بدون التزام: ادفع شهرياً عبر Wave أو Orange Money.",
    perMonth: "شهرياً",
    ctaTitle: "لنتحدث عن قائمتك.",
    ctaText: "اترك لنا اسمك واسم مطعمك. نحدد معك مكالمة أو موعداً، ثم ننشئ قائمتك.",
    request: { name: "اسمك", restaurant: "اسم مطعمك", send: "إرسال عبر واتساب", hint: "يفتح واتساب ورسالتك جاهزة: اضغط على إرسال.", error: "أدخل اسمك واسم مطعمك." },
    footer: "أبيدجان، ساحل العاج",
    menuLang: "?lang=ar",
  },
} satisfies Record<UiLocale, unknown>;

/** Home page in each language. */
const LANGS = [{ id: "fr", href: "/", label: "Français" }, { id: "en", href: "/en", label: "English" }, { id: "ar", href: "/ar", label: "العربية" }] as const;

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

const STRIP = ["poulet-braise", "houmous", "cappuccino", "poisson-braise", "falafel", "grillade-mixte", "croissant", "chawarma-poulet", "smoothie-mangue", "baklava"];
/** Backgrounds run edge to edge; content stays in a centred column. */
const WIDE = "mx-auto w-full max-w-6xl px-5 md:px-8";
const HEADING = "text-2xl leading-tight font-bold tracking-tight text-balance md:text-4xl";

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
      {/* Full-screen hero over a food photo */}
      <section className="relative isolate bg-[#0e0e10] text-white">
        <Image src="/landing/hero.webp" alt="" fill priority sizes="100vw" className="-z-20 object-cover" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(14_14_16/0.78)_0%,rgb(14_14_16/0.62)_45%,rgb(14_14_16/0.94)_100%)]" />

        <header className={`${WIDE} flex items-center justify-between gap-3 py-4`}>
          <Logo size={34} tone="light" />
          <div className="flex items-center gap-2">
            {LANGS.filter((l) => l.id !== locale).map((l) => (
              <Link key={l.id} href={l.href} lang={l.id} className="flex h-11 items-center rounded-full px-3 text-sm font-semibold">{l.label}</Link>
            ))}
          </div>
        </header>

        <div className={`${WIDE} grid items-center gap-12 pt-8 pb-16 lg:grid-cols-[minmax(0,1fr)_auto] lg:pt-14 lg:pb-20`}>
          <div className="flex flex-col gap-5">
            <span className="w-fit rounded-full bg-white/15 px-3 py-1 text-sm font-medium backdrop-blur-md">{c.badge}</span>
            <h1 className={`max-w-xl text-4xl font-extrabold tracking-[-0.025em] text-balance md:text-5xl ${locale === "ar" ? "leading-[1.3]" : "leading-[1.12]"}`}>{c.title}</h1>
            <p className="max-w-lg text-base text-white/85 md:text-lg">{c.lead}</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <a href="#demande" className="flex h-12 items-center justify-center rounded-full bg-brand-ink px-6 text-[15px] font-semibold">{c.create}</a>
              <Link href={`/chez-tantie-awa${c.menuLang}`} className="flex h-12 items-center justify-center rounded-full bg-white px-6 text-[15px] font-semibold text-[#0e0e10]">{c.example}</Link>
            </div>
            <p className="text-sm text-white/75">{c.small(from, plans.length === 1)}</p>
          </div>
          <div className="relative mx-auto w-[220px] md:w-[250px] lg:me-6">
            <div className="overflow-hidden rounded-[36px] border-8 border-[#0e0e10] bg-[#0e0e10] shadow-[0_40px_90px_-20px_rgb(0_0_0/0.7)]">
              <Image src={locale === "ar" ? "/landing/menu-preview-ar.webp" : "/landing/menu-preview.webp"} alt={c.previewAlt} width={720} height={1560} sizes="250px" className="h-auto w-full" />
            </div>
            <div className="absolute -bottom-5 -start-8 flex items-center gap-2 rounded-full bg-white px-4 py-3 text-[#0e0e10] shadow-raised">
              <span className="grid size-8 place-items-center rounded-full bg-[#e3f6ea] text-[#13803f]"><IconWhatsApp size={18} /></span>
              <span className="text-sm font-bold">{c.newOrder}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Edge-to-edge moving strip of dishes (decorative; stops with "reduce motion") */}
      <div aria-hidden dir="ltr" className="overflow-hidden bg-[#0e0e10] py-3">
        <div className="flex w-max animate-marquee">
          {[...STRIP, ...STRIP].map((k, i) => (
            <div key={`${k}-${i}`} className="relative me-3 h-36 w-28 shrink-0 overflow-hidden rounded-2xl md:h-48 md:w-40">
              <Image src={`/landing/dishes/${k}.webp`} alt="" fill sizes="(min-width: 768px) 160px, 112px" className="object-cover" />
            </div>
          ))}
        </div>
      </div>

      <section aria-labelledby="features" className={`${WIDE} py-14 md:py-20`}>
        <h2 id="features" className={HEADING}>{c.featuresTitle}</h2>
        <ul className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {c.features.map(({ title, text }, i) => {
            const { icon: Icon, tint } = ICONS[i]!;
            return (
              <li key={title} className="flex flex-col gap-4 rounded-card bg-surface-muted p-6">
                <span className={`grid size-11 place-items-center rounded-xl ${tint}`}><Icon size={22} /></span>
                <div><h3 className="text-lg font-bold">{title}</h3><p className="mt-1 text-[15px] text-ink-muted">{text}</p></div>
              </li>
            );
          })}
          <li className="flex flex-col gap-4 rounded-card bg-[#0e0e10] p-6 text-white">
            <span className="grid size-11 place-items-center rounded-xl bg-[#efe9ff] text-lg font-black text-[#5b3cc4]">ع</span>
            <div><h3 className="text-lg font-bold">{c.languages.title}</h3><p className="mt-1 text-[15px] text-white/75">{c.languages.text}</p></div>
          </li>
          <li aria-hidden className="relative min-h-44 overflow-hidden rounded-card">
            <Image src="/landing/dishes/grillade-mixte.webp" alt="" fill sizes="(min-width: 1024px) 360px, (min-width: 768px) 50vw, 100vw" className="object-cover" />
          </li>
        </ul>
      </section>

      <section aria-labelledby="steps" className="bg-surface-muted py-14 md:py-20">
        <div className={WIDE}>
          <h2 id="steps" className={HEADING}>{c.stepsTitle}</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {c.steps.map(({ title, text }, i) => (
              <li key={title} className="rounded-card bg-surface p-6">
                <span aria-hidden className="grid size-9 place-items-center rounded-full bg-brand-ink text-sm font-bold text-white tabular-nums">{i + 1}</span>
                <h3 className="mt-4 text-lg font-bold">{title}</h3>
                <p className="mt-1 text-[15px] text-ink-muted">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="demos" className={`${WIDE} py-14 md:py-20`}>
        <h2 id="demos" className={HEADING}>{c.demosTitle}</h2>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {DEMOS.map((d, i) => (
            <li key={d.slug}>
              <Link href={`/${d.slug}${c.menuLang}`} className="group block overflow-hidden rounded-card bg-surface shadow-card">
                <div className="relative aspect-[4/3] overflow-hidden bg-surface-muted">
                  <Image src={`/landing/${d.slug}.webp`} alt="" fill sizes="(min-width: 768px) 360px, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>
                <div className="p-4"><p className="font-bold">{d.name}</p><p className="text-sm text-ink-muted">{c.demos[i]}</p></div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="pricing" className="bg-[#0e0e10] py-14 text-white md:py-20">
        <div className={WIDE}>
          <h2 id="pricing" className={HEADING}>{c.pricingTitle}</h2>
          <p className="mt-2 text-white/75">{c.pricingLead}</p>
          <ul className="mt-8 flex flex-col gap-8">
            {plans.map((p) => (
              <li key={p.id} className="grid items-center gap-8 rounded-card bg-white/5 p-6 md:grid-cols-[2fr_3fr] md:p-10">
                <div>
                  <p className="text-base font-semibold">{p.name}</p>
                  <p className="mt-2 text-4xl font-extrabold tracking-tight tabular-nums md:text-5xl">{formatFCFA(p.price)}</p>
                  <p className="mt-1 text-white/75">{c.perMonth}</p>
                </div>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {features(p).map((item) => <li key={item} className="flex items-start gap-2.5 text-[15px]"><IconCheck size={18} strokeWidth={3} className="mt-0.5 shrink-0 text-[#4ade80]" />{item}</li>)}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`${WIDE} py-14 md:py-20`}>
        <div id="demande" className="grid scroll-mt-8 items-center gap-8 rounded-[28px] bg-brand-ink p-6 text-white md:grid-cols-2 md:p-10">
          <div className="flex flex-col gap-4">
            <h2 className={HEADING}>{c.ctaTitle}</h2>
            <p className="max-w-md">{c.ctaText}</p>
          </div>
          <div className="w-full max-w-md md:justify-self-end"><RequestForm copy={c.request} /></div>
        </div>
      </section>

      <footer className={`${WIDE} pb-10`}><p className="text-sm text-ink-muted">© {site.name} · {c.footer}</p></footer>
    </main>
  );
}
