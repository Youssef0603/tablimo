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

const STRIP = ["poulet-braise", "houmous", "cappuccino", "poisson-braise", "falafel", "grillade-mixte", "croissant", "chawarma-poulet", "smoothie-mangue", "baklava"];
/** Sections use the whole screen width; only the side padding grows on large screens. */
const WIDE = "w-full px-5 md:px-10 lg:px-16";
const HEADING = "text-[clamp(2.25rem,4.5vw,4.5rem)] leading-[1.1] font-black tracking-tight text-balance";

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
      <section className="relative isolate flex min-h-svh flex-col bg-[#0e0e10] text-white">
        <Image src="/landing/hero.webp" alt="" fill priority sizes="100vw" className="-z-20 object-cover" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(14_14_16/0.78)_0%,rgb(14_14_16/0.62)_45%,rgb(14_14_16/0.94)_100%)]" />

        <header className="flex w-full items-center justify-between gap-3 px-5 py-4 md:px-10 lg:px-16 lg:py-6">
          <span className="text-2xl font-black tracking-tight">{site.name}<span className="text-brand">.</span></span>
          <div className="flex items-center gap-2">
            <Link href={c.otherLang.href} lang={locale === "ar" ? "fr" : "ar"} className="flex h-11 items-center rounded-full px-3 text-sm font-semibold">{c.otherLang.label}</Link>
            <Link href={`/connexion?lang=${locale}`} className="flex h-11 items-center rounded-full bg-white/15 px-5 text-sm font-semibold backdrop-blur-md">{c.signIn}</Link>
          </div>
        </header>

        <div className="grid flex-1 items-center gap-12 px-5 pt-6 pb-14 md:px-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:px-16">
          <div className="flex flex-col gap-7">
            <span className="w-fit rounded-full bg-white/15 px-4 py-1.5 text-sm font-semibold backdrop-blur-md">{c.badge}</span>
            <h1 className={`text-[clamp(3rem,7.4vw,8.5rem)] font-black tracking-[-0.045em] text-balance ${locale === "ar" ? "leading-[1.25]" : "leading-[0.98]"}`}>{c.title}</h1>
            <p className="max-w-2xl text-lg text-white/85 lg:text-2xl">{c.lead}</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <a href="#demande" className="flex h-16 items-center justify-center rounded-full bg-brand-ink px-9 text-lg font-bold">{c.create}</a>
              <Link href={`/chez-tantie-awa${c.menuLang}`} className="flex h-16 items-center justify-center rounded-full bg-white px-9 text-lg font-bold text-[#0e0e10]">{c.example}</Link>
            </div>
            <p className="text-sm text-white/75">{c.small(from, plans.length === 1)}</p>
          </div>
          <div className="relative mx-auto w-[260px] lg:me-[3vw] lg:w-[min(340px,34svh)] lg:min-w-[280px]">
            <div className="overflow-hidden rounded-[44px] border-[10px] border-[#0e0e10] bg-[#0e0e10] shadow-[0_40px_90px_-20px_rgb(0_0_0/0.7)] lg:rotate-3 rtl:lg:-rotate-3">
              <Image src={locale === "ar" ? "/landing/menu-preview-ar.webp" : "/landing/menu-preview.webp"} alt={c.previewAlt} width={720} height={1560} sizes="340px" className="h-auto w-full" />
            </div>
            <div className="absolute -bottom-5 -start-8 flex items-center gap-2 rounded-full bg-white px-4 py-3 text-[#0e0e10] shadow-raised">
              <span className="grid size-8 place-items-center rounded-full bg-[#e3f6ea] text-[#13803f]"><IconWhatsApp size={18} /></span>
              <span className="text-sm font-bold">{c.newOrder}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Edge-to-edge moving strip of dishes (decorative; stops with "reduce motion") */}
      <div aria-hidden dir="ltr" className="overflow-hidden bg-[#0e0e10] pb-4">
        <div className="flex w-max animate-marquee">
          {[...STRIP, ...STRIP].map((k, i) => (
            <div key={`${k}-${i}`} className="relative me-4 h-56 w-44 shrink-0 overflow-hidden rounded-3xl md:h-80 md:w-64">
              <Image src={`/landing/dishes/${k}.webp`} alt="" fill sizes="(min-width: 768px) 256px, 176px" className="object-cover" />
            </div>
          ))}
        </div>
      </div>

      <section aria-labelledby="features" className={`${WIDE} py-16 lg:py-28`}>
        <h2 id="features" className={HEADING}>{c.featuresTitle}</h2>
        <ul className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {c.features.map(({ title, text }, i) => {
            const { icon: Icon, tint } = ICONS[i]!;
            return (
              <li key={title} className="flex min-h-64 flex-col justify-between gap-8 rounded-[32px] bg-surface-muted p-7 lg:p-10">
                <span className={`grid size-16 place-items-center rounded-3xl ${tint}`}><Icon size={30} /></span>
                <div><h3 className="text-2xl font-black tracking-tight lg:text-3xl">{title}</h3><p className="mt-2 text-lg text-ink-muted">{text}</p></div>
              </li>
            );
          })}
          <li className="flex min-h-64 flex-col justify-between gap-8 rounded-[32px] bg-[#0e0e10] p-7 text-white lg:p-10">
            <span className="grid size-16 place-items-center rounded-3xl bg-[#efe9ff] text-2xl font-black text-[#5b3cc4]">ع</span>
            <div><h3 className="text-2xl font-black tracking-tight lg:text-3xl">{c.languages.title}</h3><p className="mt-2 text-lg text-white/75">{c.languages.text}</p></div>
          </li>
          <li aria-hidden className="relative min-h-64 overflow-hidden rounded-[32px]">
            <Image src="/landing/dishes/grillade-mixte.webp" alt="" fill sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" className="object-cover" />
          </li>
        </ul>
      </section>

      <section aria-labelledby="steps" className="bg-brand-ink py-16 text-white lg:py-24">
        <div className={WIDE}>
          <h2 id="steps" className={HEADING}>{c.stepsTitle}</h2>
          <ol className="mt-10 grid gap-10 md:grid-cols-3">
            {c.steps.map(({ title, text }, i) => (
              <li key={title} className="border-t-2 border-white/40 pt-6">
                <span aria-hidden className="text-7xl font-black tabular-nums lg:text-8xl">{i + 1}</span>
                <h3 className="mt-4 text-2xl font-black tracking-tight lg:text-3xl">{title}</h3>
                <p className="mt-2 text-lg">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="demos">
        <h2 id="demos" className={`${WIDE} ${HEADING} py-14`}>{c.demosTitle}</h2>
        <ul className="grid md:grid-cols-3">
          {DEMOS.map((d, i) => (
            <li key={d.slug}>
              <Link href={`/${d.slug}${c.menuLang}`} className="group relative flex h-[58svh] min-h-80 items-end overflow-hidden bg-[#0e0e10] text-white md:h-[80svh]">
                <Image src={`/landing/${d.slug}.webp`} alt="" fill sizes="(min-width: 768px) 34vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,rgb(14_14_16/0.85)_100%)]" />
                <div className="relative p-7 lg:p-10"><p className="text-3xl font-black tracking-tight lg:text-4xl">{d.name}</p><p className="mt-1 text-lg text-white/85">{c.demos[i]}</p></div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="pricing" className="bg-[#0e0e10] py-16 text-white lg:py-28">
        <div className={WIDE}>
          <h2 id="pricing" className={HEADING}>{c.pricingTitle}</h2>
          <p className="mt-3 text-lg text-white/75">{c.pricingLead}</p>
          <ul className="mt-10 flex flex-col gap-10">
            {plans.map((p) => (
              <li key={p.id} className="grid items-center gap-10 border-t border-white/20 pt-10 lg:grid-cols-2">
                <div>
                  <p className="text-xl font-bold">{p.name}</p>
                  <p className="mt-2 text-[clamp(3rem,7vw,7.5rem)] leading-none font-black tracking-tight tabular-nums">{formatFCFA(p.price)}</p>
                  <p className="mt-2 text-xl text-white/75">{c.perMonth}</p>
                </div>
                <ul className="grid gap-4 sm:grid-cols-2">
                  {features(p).map((item) => <li key={item} className="flex items-start gap-3 text-lg"><IconCheck size={22} strokeWidth={3} className="mt-0.5 shrink-0 text-[#4ade80]" />{item}</li>)}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-brand-ink py-16 text-white lg:py-28">
        <div id="demande" className={`${WIDE} grid scroll-mt-8 items-center gap-10 lg:grid-cols-2`}>
          <div className="flex flex-col gap-4">
            <h2 className={HEADING}>{c.ctaTitle}</h2>
            <p className="max-w-xl text-xl">{c.ctaText}</p>
          </div>
          <div className="w-full max-w-xl lg:justify-self-end"><RequestForm copy={c.request} /></div>
        </div>
      </section>

      <footer className={`${WIDE} py-8`}><p className="text-sm text-ink-muted">© {site.name} · {c.footer}</p></footer>
    </main>
  );
}
