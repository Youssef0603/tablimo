import Image from "next/image";
import Link from "next/link";
import { unstable_cache } from "next/cache";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { IconCamera, IconChart, IconCheck, IconClock, IconQr, IconSearch, IconTag, IconWhatsApp } from "@/components/icons";
import { site, type UiLocale } from "@/config/site";
import { formatFCFA } from "@/lib/format";
import { freeMonths, planFeatures, type PlanInfo } from "@/lib/plans";
import { createAnonClient } from "@/server/db/clients";
import { RequestForm } from "./RequestForm";
import { Logo } from "@/components/brand/Logo";

type Feature = { title: string; text: string };
type Block = { eyebrow: string; title: string[]; text: string; points: string[] };

const COPY = {
  fr: {
    nav: { features: "Fonctionnalités", look: "Exemples", pricing: "Tarif" },
    eyebrow: "Menu digital pour restaurants",
    title: ["Un menu moderne.", "Des clients ravis.", "Plus de commandes."],
    lead: "Photos, prix en FCFA, menu du jour et commandes WhatsApp. Pour les maquis, restaurants, cafés et lounges d'Abidjan. Sans application pour vos clients.",
    create: "Demander mon menu", example: "Voir un exemple",
    trust: ["QR code sur la table", "Sans application", "Modifiable en 5 s", "Rapide même en 3G"],
    small: (price: string | null, single: boolean, year?: string | null) => `Nous créons votre menu · ${price ? `${single ? "" : "Dès "}${price}/mois${year ? ` ou ${year}/an` : ""} · ` : ""}Paiement Wave ou Orange Money`,
    strip: ["Scannez. Choisissez. Commandez.", "Un QR code, un menu qui donne faim."],
    previewAlt: "Aperçu d'un menu Tablimo sur téléphone",
    float: { order: "Nouvelle commande", orderSub: "2 plats · via WhatsApp", special: "Menu du jour", specialSub: "Formule poisson braisé" },
    whatsapp: {
      eyebrow: "Commandes WhatsApp", title: ["Le client choisit.", "Vous recevez la commande."],
      text: "Il ajoute ses plats, puis envoie sa sélection sur WhatsApp en un geste. Le message arrive prêt, avec les quantités et le total.",
      points: ["Plats, tailles et quantités", "Message prêt à envoyer", "Total calculé automatiquement", "Numéro de table inclus"],
    } as Block,
    waCards: { drink: "Avec une boisson ?", side: "Pour accompagner", message: "Bonjour ! Je souhaite commander :", total: "Total", lines: ["Poulet braisé", "Bissap"] },
    specials: {
      eyebrow: "Menu du jour", title: ["Votre formule du jour,", "en haut du menu."],
      text: "Annoncez vos plats du jour en grand, avec photo et prix. Ils s'affichent seulement ce jour-là, et le menu d'hier se reprend en un geste.",
      points: ["Plusieurs plats par jour", "Préparé la veille pour le lendemain", "Photo et prix mis en avant", "Disparaît le lendemain"],
    } as Block,
    specialCard: { today: "Aujourd'hui", title: "Formule poisson braisé", detail: "Poisson braisé + attiéké + bissap", more: ["Poulet braisé", "Brochettes de bœuf"] },
    owner: {
      eyebrow: "Pour le gérant", title: ["Un prix change ?", "C'est fait en 5 secondes."],
      text: "Depuis son téléphone, le gérant change un prix, marque un plat épuisé ou ajoute une photo. Le menu des clients se met à jour tout de suite.",
      points: ["Prix et disponibilité en un geste", "Photos prises avec le téléphone", "Statistiques : vues et commandes", "Nous restons joignables sur WhatsApp"],
    } as Block,
    ownerCard: { title: "Grillades", available: "Disponible", soldOut: "Épuisé", saved: "Prix enregistré", dishes: ["Poulet braisé", "Brochettes", "Poisson braisé"] },
    gridEyebrow: "Pensé pour vos clients", gridTitle: ["Tout ce qu'il faut.", "Rien de compliqué."],
    gridLead: "Un menu rapide à parcourir, simple à gérer, et qui donne envie de commander.",
    grid: [
      { title: "Un scan, c'est ouvert", text: "Pas d'application, pas de compte. L'appareil photo suffit." },
      { title: "De belles photos", text: "Vos plats donnent envie avant même la commande." },
      { title: "Catégories et recherche", text: "Le client trouve son plat en quelques secondes." },
      { title: "Français, English, العربية", text: "Chacun lit le menu dans sa langue, l'arabe de droite à gauche." },
      { title: "Prix clairs en FCFA", text: "Tailles et variantes, chacune avec son prix." },
      { title: "Ouvert ou fermé", text: "Vos horaires s'affichent automatiquement." },
      { title: "Commandes WhatsApp", text: "Directement sur votre téléphone, sans commission." },
      { title: "Statistiques", text: "Vues du menu, plats les plus consultés, commandes." },
    ] as Feature[],
    look: {
      eyebrow: "À votre image", title: ["Votre restaurant.", "Vos couleurs."] as [string, string],
      text: "Logo, photo de couverture, couleur principale et fond : chaque menu ressemble à son restaurant. Nous le préparons pour vous.",
      demos: ["Maquis · Marcory", "Libanais · Zone 4", "Café · Plateau"], view: "Voir le menu",
    },
    stepsEyebrow: "Comment ça marche", stepsTitle: ["Trois étapes.", "Aucun effort pour vous."] as [string, string],
    steps: [
      { title: "Écrivez-nous", text: "Votre nom et celui de votre restaurant, envoyés sur WhatsApp." },
      { title: "On se parle", text: "Un appel ou un rendez-vous pour voir votre menu et régler l'abonnement." },
      { title: "Votre menu est prêt", text: "Nous le créons. Vous posez vos QR codes sur les tables." },
    ] as Feature[],
    pricingEyebrow: "Tarif", pricingTitle: "Un seul prix, tout compris",
    pricingLead: "Sans engagement : payez au mois ou à l'année, par Wave ou Orange Money.",
    perMonth: "par mois",
    yearly: (price: string, free: number) => `ou ${price} par an${free ? ` · ${free} mois offerts` : ""}`,
    ctaEyebrow: "Parlons-en", ctaTitle: "Parlons de votre menu.",
    ctaText: "Laissez-nous votre nom et celui de votre restaurant. Nous fixons un appel ou un rendez-vous, puis nous créons votre menu.",
    request: { name: "Votre nom", restaurant: "Nom de votre restaurant", send: "Envoyer sur WhatsApp", hint: "WhatsApp s'ouvre avec votre message prêt : appuyez sur Envoyer.", error: "Indiquez votre nom et celui de votre restaurant." },
    footer: "Abidjan, Côte d'Ivoire",
    menuLang: "",
  },
  en: {
    nav: { features: "Features", look: "Examples", pricing: "Pricing" },
    eyebrow: "Digital menu for restaurants",
    title: ["A modern menu.", "Happy customers.", "More orders."],
    lead: "Photos, prices in FCFA, menu of the day and WhatsApp orders. For maquis, restaurants, cafés and lounges in Abidjan. No app for your customers.",
    create: "Request my menu", example: "See an example",
    trust: ["QR code on the table", "No app needed", "Updated in 5 s", "Fast even on 3G"],
    small: (price: string | null, single: boolean, year?: string | null) => `We build your menu · ${price ? `${single ? "" : "From "}${price}/month${year ? ` or ${year}/year` : ""} · ` : ""}Pay with Wave or Orange Money`,
    strip: ["Scan. Choose. Order.", "One QR code, a menu that makes people hungry."],
    previewAlt: "Preview of a Tablimo menu on a phone",
    float: { order: "New order", orderSub: "2 dishes · via WhatsApp", special: "Dish of the day", specialSub: "Grilled fish set menu" },
    whatsapp: {
      eyebrow: "WhatsApp orders", title: ["Customers choose.", "You get the order."],
      text: "They add their dishes, then send their selection on WhatsApp in one tap. The message arrives ready, with quantities and the total.",
      points: ["Dishes, sizes and quantities", "Message ready to send", "Total calculated automatically", "Table number included"],
    },
    waCards: { drink: "Add a drink?", side: "On the side", message: "Hello! I'd like to order:", total: "Total", lines: ["Braised chicken", "Bissap"] },
    specials: {
      eyebrow: "Dish of the day", title: ["Today's special,", "at the top of the menu."],
      text: "Announce your dishes of the day in big, with photo and price. They show only on that day, and yesterday's menu can be reused in one tap.",
      points: ["Several dishes per day", "Prepare tomorrow's the day before", "Photo and price up front", "Gone the next day"],
    },
    specialCard: { today: "Today", title: "Grilled fish set menu", detail: "Grilled fish + attiéké + bissap", more: ["Braised chicken", "Beef skewers"] },
    owner: {
      eyebrow: "For the manager", title: ["A price changes?", "Done in 5 seconds."],
      text: "From their phone, the manager changes a price, marks a dish sold out or adds a photo. Customers see the new menu right away.",
      points: ["Price and availability in one tap", "Photos taken with the phone", "Statistics: views and orders", "We're one WhatsApp away"],
    },
    ownerCard: { title: "Grills", available: "Available", soldOut: "Sold out", saved: "Price saved", dishes: ["Braised chicken", "Skewers", "Grilled fish"] },
    gridEyebrow: "Designed for your customers", gridTitle: ["Everything you need.", "Nothing complicated."],
    gridLead: "A menu that's quick to browse, simple to manage, and makes people want to order.",
    grid: [
      { title: "One scan, it's open", text: "No app, no account. The camera is enough." },
      { title: "Beautiful photos", text: "Your dishes look tempting before anyone orders." },
      { title: "Categories and search", text: "Customers find their dish in seconds." },
      { title: "Français, English, العربية", text: "Everyone reads the menu in their language, Arabic right to left." },
      { title: "Clear prices in FCFA", text: "Sizes and options, each with its own price." },
      { title: "Open or closed", text: "Your opening hours are shown automatically." },
      { title: "WhatsApp orders", text: "Straight to your phone, no commission." },
      { title: "Statistics", text: "Menu views, most viewed dishes, orders." },
    ],
    look: {
      eyebrow: "Your brand", title: ["Your restaurant.", "Your colours."],
      text: "Logo, cover photo, main colour and background: every menu looks like its restaurant. We set it up for you.",
      demos: ["Maquis · Marcory", "Lebanese · Zone 4", "Café · Plateau"], view: "View menu",
    },
    stepsEyebrow: "How it works", stepsTitle: ["Three steps.", "No effort for you."],
    steps: [
      { title: "Message us", text: "Your name and your restaurant's name, sent on WhatsApp." },
      { title: "We talk", text: "A call or a meeting to go over your menu and set up the subscription." },
      { title: "Your menu is ready", text: "We build it. You put your QR codes on the tables." },
    ],
    pricingEyebrow: "Pricing", pricingTitle: "One price, everything included",
    pricingLead: "No commitment: pay monthly or yearly with Wave or Orange Money.",
    perMonth: "per month",
    yearly: (price: string, free: number) => `or ${price} per year${free ? ` · ${free} months free` : ""}`,
    ctaEyebrow: "Let's talk", ctaTitle: "Let's talk about your menu.",
    ctaText: "Leave us your name and your restaurant's name. We'll set up a call or a meeting, then build your menu.",
    request: { name: "Your name", restaurant: "Restaurant name", send: "Send on WhatsApp", hint: "WhatsApp opens with your message ready: just press Send.", error: "Please enter your name and your restaurant's name." },
    footer: "Abidjan, Côte d'Ivoire",
    menuLang: "?lang=en",
  },
  ar: {
    nav: { features: "المزايا", look: "أمثلة", pricing: "السعر" },
    eyebrow: "قائمة طعام رقمية للمطاعم",
    title: ["قائمة عصرية.", "زبائن سعداء.", "طلبات أكثر."],
    lead: "صور، أسعار بالفرنك الإفريقي، طبق اليوم وطلبات عبر واتساب. للمطاعم والمقاهي والصالات في أبيدجان. بدون تطبيق لزبائنك.",
    create: "اطلب قائمتي", example: "شاهد مثالاً",
    trust: ["رمز QR على الطاولة", "بدون تطبيق", "تعديل في 5 ثوانٍ", "سريعة حتى على 3G"],
    small: (price: string | null, single: boolean, year?: string | null) => `ننشئ قائمتك لك · ${price ? `${single ? "" : "ابتداءً من "}${price} شهرياً${year ? ` أو ${year} سنوياً` : ""} · ` : ""}الدفع عبر Wave أو Orange Money`,
    strip: ["امسح. اختر. اطلب.", "رمز QR واحد، وقائمة تفتح الشهية."],
    previewAlt: "معاينة قائمة Tablimo على الهاتف",
    float: { order: "طلب جديد", orderSub: "طبقان · عبر واتساب", special: "طبق اليوم", specialSub: "وجبة السمك المشوي" },
    whatsapp: {
      eyebrow: "طلبات واتساب", title: ["الزبون يختار.", "وأنت تستلم الطلب."],
      text: "يضيف أطباقه ثم يرسل اختياره عبر واتساب بلمسة واحدة. تصلك الرسالة جاهزة بالكميات والمجموع.",
      points: ["الأطباق والأحجام والكميات", "رسالة جاهزة للإرسال", "المجموع يُحسب تلقائياً", "رقم الطاولة مضمَّن"],
    },
    waCards: { drink: "مع مشروب؟", side: "إلى جانب الطبق", message: "مرحباً! أريد أن أطلب:", total: "المجموع", lines: ["دجاج مشوي", "بيساب"] },
    specials: {
      eyebrow: "طبق اليوم", title: ["عرض اليوم،", "في أعلى القائمة."],
      text: "أعلن عن أطباق اليوم بشكل بارز مع الصورة والسعر. تظهر في ذلك اليوم فقط، ويمكن إعادة قائمة الأمس بلمسة واحدة.",
      points: ["عدة أطباق في اليوم", "حضّر قائمة الغد من اليوم", "الصورة والسعر في الواجهة", "تختفي في اليوم التالي"],
    },
    specialCard: { today: "اليوم", title: "وجبة السمك المشوي", detail: "سمك مشوي + أتيكي + بيساب", more: ["دجاج مشوي", "أسياخ لحم"] },
    owner: {
      eyebrow: "للمدير", title: ["تغيّر سعر؟", "يتم ذلك في 5 ثوانٍ."],
      text: "من هاتفه، يغيّر المدير سعراً أو يضع علامة «نفد» على طبق أو يضيف صورة. يرى الزبائن القائمة الجديدة فوراً.",
      points: ["السعر والتوفر بلمسة واحدة", "صور بكاميرا الهاتف", "إحصاءات: المشاهدات والطلبات", "نحن على بُعد رسالة واتساب"],
    },
    ownerCard: { title: "المشاوي", available: "متوفر", soldOut: "نفد", saved: "تم حفظ السعر", dishes: ["دجاج مشوي", "أسياخ", "سمك مشوي"] },
    gridEyebrow: "مصمَّمة لزبائنك", gridTitle: ["كل ما تحتاجه.", "بلا تعقيد."],
    gridLead: "قائمة سريعة التصفح، سهلة الإدارة، وتشجّع على الطلب.",
    grid: [
      { title: "مسحة واحدة وتظهر", text: "بدون تطبيق وبدون حساب. الكاميرا تكفي." },
      { title: "صور جميلة", text: "أطباقك تفتح الشهية قبل الطلب." },
      { title: "فئات وبحث", text: "يجد الزبون طبقه في ثوانٍ." },
      { title: "Français، English، العربية", text: "كلٌّ يقرأ القائمة بلغته، والعربية من اليمين إلى اليسار." },
      { title: "أسعار واضحة بالفرنك", text: "أحجام وخيارات، لكلٍّ سعره." },
      { title: "مفتوح أو مغلق", text: "مواعيد عملك تظهر تلقائياً." },
      { title: "طلبات واتساب", text: "مباشرة إلى هاتفك، بدون عمولة." },
      { title: "إحصاءات", text: "مشاهدات القائمة، الأطباق الأكثر مشاهدة، الطلبات." },
    ],
    look: {
      eyebrow: "على صورتك", title: ["مطعمك.", "ألوانك."],
      text: "الشعار وصورة الغلاف واللون الرئيسي والخلفية: كل قائمة تشبه مطعمها. نحن نجهّزها لك.",
      demos: ["ماكي · ماركوري", "لبناني · زون 4", "مقهى · بلاتو"], view: "عرض القائمة",
    },
    stepsEyebrow: "كيف تعمل الخدمة", stepsTitle: ["ثلاث خطوات.", "بلا أي جهد منك."],
    steps: [
      { title: "راسلنا", text: "أرسل اسمك واسم مطعمك عبر واتساب." },
      { title: "نتحدث", text: "مكالمة أو موعد للاطلاع على قائمتك ودفع الاشتراك." },
      { title: "قائمتك جاهزة", text: "ننشئها لك، وتضع رموز QR على الطاولات." },
    ],
    pricingEyebrow: "السعر", pricingTitle: "سعر واحد، كل شيء مشمول",
    pricingLead: "بدون التزام: ادفع شهرياً أو سنوياً عبر Wave أو Orange Money.",
    perMonth: "شهرياً",
    yearly: (price: string, free: number) => `أو ${price} سنوياً${free === 2 ? " · شهران مجاناً" : free ? ` · ${free} أشهر مجاناً` : ""}`,
    ctaEyebrow: "لنتحدث", ctaTitle: "لنتحدث عن قائمتك.",
    ctaText: "اترك لنا اسمك واسم مطعمك. نحدد معك مكالمة أو موعداً، ثم ننشئ قائمتك.",
    request: { name: "اسمك", restaurant: "اسم مطعمك", send: "إرسال عبر واتساب", hint: "يفتح واتساب ورسالتك جاهزة: اضغط على إرسال.", error: "أدخل اسمك واسم مطعمك." },
    footer: "أبيدجان، ساحل العاج",
    menuLang: "?lang=ar",
  },
} satisfies Record<UiLocale, unknown>;

/** Home page in each language. */
const LANGS = [{ id: "fr", href: "/", label: "Français" }, { id: "en", href: "/en", label: "English" }, { id: "ar", href: "/ar", label: "العربية" }] as const;

type Icon = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;
const GRID_ICONS: (Icon | "ar")[] = [IconQr, IconCamera, IconSearch, "ar", IconTag, IconClock, IconWhatsApp, IconChart];
const TINTS = ["bg-[#fdebd8] text-[#b4501f]", "bg-[#fbe4dc] text-[#b64625]", "bg-[#e2f2e7] text-[#1f7a45]", "bg-[#ece7fb] text-[#5b3cc4]"];
const DEMOS = [
  { slug: "chez-tantie-awa", name: "Chez Tantie Awa", accent: "#D35400" },
  { slug: "le-cedre", name: "Le Cèdre", accent: "#1F6F50" },
  { slug: "cafe-du-plateau", name: "Café du Plateau", accent: "#6B4226" },
];

/* Warm, calm palette for the public site (fixed: the landing is the same in light and dark mode). */
const INK = "text-[#1b1a17]";
const MUTED = "text-[#6b655c]";
const WIDE = "mx-auto w-full max-w-6xl px-5 md:px-8";
const H2 = "text-[32px] leading-[1.08] font-semibold tracking-[-0.03em] text-balance md:text-[44px]";

export const getPlans = unstable_cache(async (): Promise<PlanInfo[]> => {
  const { data } = await createAnonClient().from("plans").select("id, name, price_fcfa_monthly, price_fcfa_yearly, limits, features").eq("active", true).order("sort");
  return (data ?? []).map((p) => ({ id: p.id, name: p.name, price: p.price_fcfa_monthly, yearly: p.price_fcfa_yearly, limits: p.limits as Record<string, number>, features: p.features as Record<string, boolean> }));
}, ["landing-plans"], { revalidate: 3600, tags: ["plans"] });

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[#fbe7d7] px-3 py-1.5 text-[11px] font-bold tracking-[0.08em] text-[#9a3d1f] uppercase">
      <span aria-hidden className="size-1.5 rounded-full bg-current" />{children}
    </span>
  );
}

function Checks({ items, className = "flex flex-col gap-3" }: { items: string[]; className?: string }) {
  return (
    <ul className={className}>
      {items.map((p) => (
        <li key={p} className="flex items-start gap-3 text-[15px] text-[#3d3934]">
          <span className="mt-px grid size-6 shrink-0 place-items-center rounded-full bg-[#f2b25c] text-[#1b1a17]"><IconCheck size={13} strokeWidth={3.2} /></span>{p}
        </li>
      ))}
    </ul>
  );
}

function Phone({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-[38px] border-[7px] border-[#1b1a17] bg-[#1b1a17] shadow-[0_40px_80px_-30px_rgb(27_26_23/0.55)] ${className}`}>
      <span aria-hidden className="absolute top-2 left-1/2 z-10 h-4 w-20 -translate-x-1/2 rounded-full bg-[#1b1a17]" />
      {children}
    </div>
  );
}

function FloatCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`absolute rounded-2xl bg-white p-3 shadow-[0_18px_40px_-18px_rgb(27_26_23/0.45)] ${className}`}>{children}</div>;
}

/** A text column and a visual, side by side; `flip` puts the visual first on large screens. */
function Split({ block, visual, flip, tone = "white" }: { block: Block; visual: ReactNode; flip?: boolean; tone?: "white" | "cream" }) {
  return (
    <section className={tone === "cream" ? "bg-[#f7f2ea]" : "bg-white"}>
      <div className={`${WIDE} grid items-center gap-12 py-16 md:py-24 lg:grid-cols-2 lg:gap-16`}>
        <div className={`flex flex-col gap-5 ${flip ? "lg:order-2" : ""}`}>
          <Eyebrow>{block.eyebrow}</Eyebrow>
          <h2 className={`${H2} ${INK}`}>{block.title[0]}<br />{block.title[1]}</h2>
          <p className={`max-w-lg text-[17px] leading-relaxed ${MUTED}`}>{block.text}</p>
          <Checks items={block.points} />
        </div>
        <div className={`relative flex justify-center ${flip ? "lg:order-1" : ""}`}>{visual}</div>
      </div>
    </section>
  );
}

const fcfa = (n: number) => <bdi dir="ltr">{formatFCFA(n)}</bdi>;

export async function Landing({ locale, features = planFeatures }: { locale: UiLocale; features?: (p: PlanInfo) => string[] }) {
  const c = COPY[locale];
  const ar = locale === "ar";
  const plans = await getPlans().catch(() => []);
  const from = plans.length ? formatFCFA(Math.min(...plans.map((p) => p.price))) : null;
  const preview = ar ? "/landing/menu-preview-ar.webp" : "/landing/menu-preview.webp";
  const example = `/chez-tantie-awa${c.menuLang}`;

  return (
    <main className={`overflow-x-clip bg-white ${INK}`} dir={ar ? "rtl" : "ltr"} lang={locale}>
      <header className="sticky top-0 z-30 border-b border-[#efe8dc] bg-white/90 backdrop-blur-md">
        <div className={`${WIDE} flex h-16 items-center justify-between gap-4`}>
          <Logo size={32} />
          <nav className={`hidden items-center gap-7 text-[15px] font-medium md:flex ${MUTED}`}>
            <a href="#fonctionnalites" className="hover:text-[#1b1a17]">{c.nav.features}</a>
            <a href="#exemples" className="hover:text-[#1b1a17]">{c.nav.look}</a>
            <a href="#tarif" className="hover:text-[#1b1a17]">{c.nav.pricing}</a>
          </nav>
          <div className="flex items-center gap-1">
            {LANGS.filter((l) => l.id !== locale).map((l) => (
              <Link key={l.id} href={l.href} lang={l.id} className={`hidden h-10 items-center rounded-full px-3 text-sm font-semibold sm:flex ${MUTED} hover:text-[#1b1a17]`}>{l.label}</Link>
            ))}
            <a href="#demande" className="ms-2 flex h-10 items-center rounded-full bg-[#b64625] px-4 text-sm font-semibold text-white hover:bg-[#a03d20]">{c.create}</a>
          </div>
        </div>
        <div className="flex justify-center gap-1 pb-2 sm:hidden">
          {LANGS.filter((l) => l.id !== locale).map((l) => (
            <Link key={l.id} href={l.href} lang={l.id} className={`flex h-8 items-center rounded-full px-3 text-[13px] font-semibold ${MUTED}`}>{l.label}</Link>
          ))}
        </div>
      </header>

      {/* Hero */}
      <section className="bg-[#fbf7f0]">
        <div className={`${WIDE} grid items-center gap-12 py-12 md:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:py-20`}>
          <div className="flex flex-col gap-6">
            <Eyebrow>{c.eyebrow}</Eyebrow>
            <h1 className={`text-[38px] font-bold tracking-[-0.035em] md:text-[48px] ${ar ? "leading-[1.25]" : "leading-[1.02]"}`}>
              {c.title[0]}<br />{c.title[1]}<br /><span className="text-[#b64625]">{c.title[2]}</span>
            </h1>
            <p className={`max-w-lg text-[17px] leading-relaxed ${MUTED}`}>{c.lead}</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <a href="#demande" className="flex h-13 items-center justify-center gap-2 rounded-full bg-[#b64625] px-7 text-[15px] font-semibold text-white shadow-[0_10px_24px_-10px_rgb(182_70_37/0.7)] hover:bg-[#a03d20]">
                {c.create} <span aria-hidden className="rtl:rotate-180">→</span>
              </a>
              <Link href={example} className="flex h-13 items-center justify-center gap-2 rounded-full border border-[#d9d0c2] bg-white px-7 text-[15px] font-semibold hover:border-[#1b1a17]">
                <span aria-hidden className="text-xs">▶</span> {c.example}
              </Link>
            </div>
            <ul className={`grid grid-cols-2 gap-x-6 gap-y-3 pt-2 text-[13px] sm:grid-cols-4 ${MUTED}`}>
              {c.trust.map((tItem, i) => {
                const I = [IconQr, IconCheck, IconTag, IconClock][i]!;
                return <li key={tItem} className="flex items-center gap-2"><I size={18} className="shrink-0 text-[#1b1a17]" />{tItem}</li>;
              })}
            </ul>
            <p className={`text-[13px] ${MUTED}`}>{c.small(from, plans.length === 1, plans.length === 1 && plans[0]!.yearly ? formatFCFA(plans[0]!.yearly) : null)}</p>
          </div>

          <div className="relative">
            <div className="relative aspect-[5/4] overflow-hidden rounded-[32px] bg-[#e9dfd0]">
              <Image src="/landing/hero.webp" alt="" fill priority sizes="(min-width: 1024px) 600px, 100vw" className="object-cover" />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent" />
            </div>
            <div className="absolute -bottom-8 end-4 w-[150px] md:end-8 md:w-[210px]">
              <Phone><Image src={preview} alt={c.previewAlt} width={720} height={1560} sizes="210px" className="h-auto w-full" /></Phone>
            </div>
            <FloatCard className="start-4 top-5 hidden w-56 items-center gap-3 sm:flex md:start-6">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e3f6ea] text-[#13803f]"><IconWhatsApp size={20} /></span>
              <span><span className="block text-sm font-bold">{c.float.order}</span><span className={`block text-xs ${MUTED}`}>{c.float.orderSub}</span></span>
            </FloatCard>
            <FloatCard className="start-4 bottom-6 hidden w-64 items-center gap-3 sm:flex md:start-6">
              <span className="relative size-12 shrink-0 overflow-hidden rounded-xl"><Image src="/landing/dishes/poisson-braise.webp" alt="" fill sizes="48px" className="object-cover" /></span>
              <span className="min-w-0"><span className="block text-[11px] font-bold tracking-wide text-[#b64625] uppercase">{c.float.special}</span><span className="block truncate text-sm font-bold">{c.float.specialSub}</span><span className={`block text-xs ${MUTED}`}>{fcfa(5000)}</span></span>
            </FloatCard>
          </div>
        </div>
      </section>

      <div className="border-y border-[#efe8dc] bg-white py-4 text-center text-sm">
        <span className="font-semibold">{c.strip[0]}</span> <span className={`ms-2 ${MUTED}`}>{c.strip[1]}</span>
      </div>

      {/* 1. WhatsApp orders */}
      <Split block={c.whatsapp} visual={
        <div className="relative w-full max-w-md py-6">
          <Phone className="mx-auto w-[220px] md:w-[250px]"><Image src={preview} alt="" width={720} height={1560} sizes="250px" className="h-auto w-full" /></Phone>
          <FloatCard className="start-0 top-10 w-36 -rotate-6 sm:w-40">
            <p className="mb-2 text-xs font-bold">{c.waCards.drink}</p>
            <span className="relative block aspect-square overflow-hidden rounded-xl"><Image src="/landing/dishes/smoothie-mangue.webp" alt="" fill sizes="160px" className="object-cover" /></span>
            <p className="mt-2 flex items-center justify-between text-xs font-semibold">{fcfa(2500)}<span className="grid size-6 place-items-center rounded-full bg-[#f2b25c] text-sm">+</span></p>
          </FloatCard>
          <FloatCard className="end-0 top-32 w-36 rotate-6 sm:w-40">
            <p className="mb-2 text-xs font-bold">{c.waCards.side}</p>
            <span className="relative block aspect-square overflow-hidden rounded-xl"><Image src="/landing/dishes/houmous.webp" alt="" fill sizes="160px" className="object-cover" /></span>
            <p className="mt-2 flex items-center justify-between text-xs font-semibold">{fcfa(3000)}<span className="grid size-6 place-items-center rounded-full bg-[#f2b25c] text-sm">+</span></p>
          </FloatCard>
          <FloatCard className="end-2 -bottom-2 w-56 bg-[#dcf8c6] sm:end-6">
            <p className="text-xs font-semibold">{c.waCards.message}</p>
            <p className="mt-1 text-xs">1 × {c.waCards.lines[0]} <span className="text-[#5a6b53]">({fcfa(4000)})</span><br />1 × {c.waCards.lines[1]} <span className="text-[#5a6b53]">({fcfa(1000)})</span></p>
            <p className="mt-1 text-xs font-bold">{c.waCards.total} : {fcfa(5000)}</p>
          </FloatCard>
        </div>
      } />

      {/* 2. Dish of the day */}
      <Split flip tone="cream" block={c.specials} visual={
        <div className="w-full max-w-md rounded-[28px] bg-white p-5 shadow-[0_30px_60px_-30px_rgb(27_26_23/0.4)]">
          <div className="relative aspect-[16/10] overflow-hidden rounded-2xl">
            <Image src="/landing/dishes/poisson-braise.webp" alt="" fill sizes="420px" className="object-cover" />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
            <span className="absolute top-3 start-3 rounded-full bg-[#b64625] px-2.5 py-1 text-[11px] font-bold tracking-wide text-white uppercase">{c.specialCard.today}</span>
            <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-3 text-white">
              <div><p className="text-lg font-bold">{c.specialCard.title}</p><p className="text-xs text-white/85">{c.specialCard.detail}</p></div>
              <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#1b1a17]">{fcfa(5000)}</span>
            </div>
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-3">
            {["poulet-braise", "grillade-mixte"].map((k, i) => (
              <li key={k} className="flex items-center gap-2.5 rounded-xl bg-[#f7f2ea] p-2">
                <span className="relative size-11 shrink-0 overflow-hidden rounded-lg"><Image src={`/landing/dishes/${k}.webp`} alt="" fill sizes="44px" className="object-cover" /></span>
                <span className="min-w-0"><span className="block truncate text-[13px] font-semibold">{c.specialCard.more[i]}</span><span className={`block text-xs ${MUTED}`}>{fcfa(i ? 3000 : 4000)}</span></span>
              </li>
            ))}
          </ul>
        </div>
      } />

      {/* 3. The manager edits */}
      <Split block={c.owner} visual={
        <div className="relative w-full max-w-md">
          <div className="rounded-[28px] bg-white p-5 shadow-[0_30px_60px_-30px_rgb(27_26_23/0.4)] ring-1 ring-[#efe8dc]">
            <p className="mb-3 font-semibold">{c.ownerCard.title}</p>
            <ul className="divide-y divide-[#efe8dc]">
              {([["poulet-braise", 4000, true], ["grillade-mixte", 3000, false], ["poisson-braise", 5000, true]] as const).map(([k, p, on], i) => { const n = c.ownerCard.dishes[i]; return (
                <li key={k} className="flex items-center gap-3 py-3">
                  <span className="relative size-11 shrink-0 overflow-hidden rounded-lg"><Image src={`/landing/dishes/${k}.webp`} alt="" fill sizes="44px" className="object-cover" /></span>
                  <span className={`min-w-0 flex-1 truncate text-sm font-semibold ${on ? "" : "text-[#9b9488] line-through"}`}>{n}</span>
                  <span dir="ltr" className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold tabular-nums ${k === "poulet-braise" ? "border-[#b64625] ring-2 ring-[#b64625]/15" : "border-[#e2d9cb]"}`}>{formatFCFA(p)}</span>
                  <span className={`relative h-5 w-9 shrink-0 rounded-full ${on ? "bg-[#2e9b57]" : "bg-[#d6cfc3]"}`}><span className={`absolute top-0.5 size-4 rounded-full bg-white shadow ${on ? "end-0.5" : "start-0.5"}`} /></span>
                  <span className="sr-only">{on ? c.ownerCard.available : c.ownerCard.soldOut}</span>
                </li>
              ); })}
            </ul>
          </div>
          <FloatCard className="-end-2 -top-5 flex items-center gap-2 px-4 sm:-end-6">
            <span className="grid size-6 place-items-center rounded-full bg-[#2e9b57] text-white"><IconCheck size={13} strokeWidth={3} /></span>
            <span className="text-sm font-semibold">{c.ownerCard.saved}</span>
          </FloatCard>
          <FloatCard className="-start-3 -bottom-5 px-4 sm:-start-6">
            <span className="rounded-full bg-[#fbe4dc] px-2.5 py-1 text-xs font-bold text-[#b64625]">{c.ownerCard.soldOut}</span>
          </FloatCard>
        </div>
      } />

      {/* Feature grid */}
      <section id="fonctionnalites" className="scroll-mt-20 bg-white">
        <div className={`${WIDE} py-16 md:py-24`}>
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
            <Eyebrow>{c.gridEyebrow}</Eyebrow>
            <h2 className={H2}>{c.gridTitle[0]}<br />{c.gridTitle[1]}</h2>
            <p className={`text-[17px] ${MUTED}`}>{c.gridLead}</p>
          </div>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {c.grid.map((f, i) => {
              const I = GRID_ICONS[i]!;
              return (
                <li key={f.title} className="flex flex-col gap-4 rounded-2xl border border-[#efe8dc] bg-white p-6 transition-shadow hover:shadow-[0_20px_40px_-28px_rgb(27_26_23/0.45)]">
                  <span className={`grid size-11 place-items-center rounded-xl ${TINTS[i % 4]}`}>{I === "ar" ? <span className="text-lg font-black">ع</span> : <I size={20} />}</span>
                  <div><h3 className="font-semibold">{f.title}</h3><p className={`mt-1.5 text-[15px] leading-relaxed ${MUTED}`}>{f.text}</p></div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Your restaurant, your colours */}
      <section id="exemples" className="scroll-mt-20 bg-[#fbf7f0]">
        <div className={`${WIDE} grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]`}>
          <div className="flex flex-col gap-5">
            <Eyebrow>{c.look.eyebrow}</Eyebrow>
            <h2 className={H2}>{c.look.title[0]}<br />{c.look.title[1]}</h2>
            <p className={`max-w-md text-[17px] leading-relaxed ${MUTED}`}>{c.look.text}</p>
            <a href="#demande" className="flex h-12 w-fit items-center gap-2 rounded-full bg-[#f2b25c] px-6 text-[15px] font-semibold hover:bg-[#eaa544]">{c.create} <span aria-hidden className="rtl:rotate-180">→</span></a>
          </div>
          <ul className="flex items-center justify-center gap-3 sm:gap-5" dir="ltr">
            {DEMOS.map((d, i) => (
              <li key={d.slug} className={i === 1 ? "z-10 w-[34%] max-w-[200px]" : `w-[30%] max-w-[180px] ${i === 0 ? "-rotate-6 translate-y-4" : "rotate-6 translate-y-4"}`}>
                <Link href={`/${d.slug}${c.menuLang}`} aria-label={`${d.name} · ${c.look.demos[i]}`} className="block transition-transform hover:-translate-y-1">
                  <Phone className="aspect-[9/19]">
                    <Image src={`/landing/${d.slug}.webp`} alt="" fill sizes="200px" className="object-cover" />
                    <div className="absolute inset-0 flex flex-col items-center justify-end gap-2 bg-gradient-to-t from-black/85 via-black/35 to-black/10 p-3 pb-6 text-center text-white">
                      <p className="font-serif text-[15px] leading-tight font-bold sm:text-2xl">{d.name}</p>
                      <p className="hidden text-[11px] tracking-wide text-white/80 uppercase sm:block">{c.look.demos[i]}</p>
                      <span className="mt-1 rounded-full px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap sm:mt-2 sm:px-3 sm:py-1.5 sm:text-xs" style={{ background: d.accent }}>{c.look.view}</span>
                    </div>
                  </Phone>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-white">
        <div className={`${WIDE} py-16 md:py-24`}>
          <div className="flex flex-col gap-4">
            <Eyebrow>{c.stepsEyebrow}</Eyebrow>
            <h2 className={H2}>{c.stepsTitle[0]}<br />{c.stepsTitle[1]}</h2>
          </div>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {c.steps.map(({ title, text }, i) => (
              <li key={title} className="rounded-2xl border border-[#efe8dc] p-6">
                <span aria-hidden className="grid size-10 place-items-center rounded-full bg-[#fbe7d7] text-sm font-bold text-[#9a3d1f] tabular-nums">{i + 1}</span>
                <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                <p className={`mt-1.5 text-[15px] leading-relaxed ${MUTED}`}>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Pricing */}
      <section id="tarif" className="scroll-mt-20 bg-[#f7f2ea]">
        <div className={`${WIDE} py-16 md:py-24`}>
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
            <Eyebrow>{c.pricingEyebrow}</Eyebrow>
            <h2 className={H2}>{c.pricingTitle}</h2>
            <p className={`text-[17px] ${MUTED}`}>{c.pricingLead}</p>
          </div>
          <ul className="mx-auto mt-10 flex max-w-4xl flex-col gap-6">
            {plans.map((p) => (
              <li key={p.id} className="grid items-center gap-8 rounded-[28px] bg-white p-7 shadow-[0_30px_60px_-40px_rgb(27_26_23/0.45)] md:grid-cols-[2fr_3fr] md:p-10">
                <div>
                  <p className="font-semibold text-[#b64625]">{p.name}</p>
                  <p className="mt-2 text-5xl font-bold tracking-tight tabular-nums">{fcfa(p.price)}</p>
                  <p className={`mt-1 ${MUTED}`}>{c.perMonth}</p>
                  {p.yearly && <p className="mt-3 w-fit rounded-full bg-[#e2f2e7] px-3 py-1 text-sm font-semibold text-[#1f7a45]">{c.yearly(formatFCFA(p.yearly), freeMonths(p))}</p>}
                  <a href="#demande" className="mt-6 flex h-12 w-fit items-center rounded-full bg-[#1b1a17] px-6 text-[15px] font-semibold text-white hover:bg-black">{c.create}</a>
                </div>
                <Checks items={features(p)} className="grid gap-x-6 gap-y-3 sm:grid-cols-2" />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Request */}
      <section className="bg-white">
        <div className={`${WIDE} py-16 md:py-24`}>
          <div id="demande" className="grid scroll-mt-24 items-center gap-10 rounded-[32px] bg-[#fbf7f0] p-6 ring-1 ring-[#efe8dc] md:grid-cols-2 md:p-12">
            <div className="flex flex-col gap-4">
              <Eyebrow>{c.ctaEyebrow}</Eyebrow>
              <h2 className={H2}>{c.ctaTitle}</h2>
              <p className={`max-w-md text-[17px] leading-relaxed ${MUTED}`}>{c.ctaText}</p>
            </div>
            <div className="w-full max-w-md md:justify-self-end"><RequestForm copy={c.request} /></div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#efe8dc]">
        <div className={`${WIDE} flex flex-wrap items-center justify-between gap-3 py-8`}>
          <Logo size={26} />
          <p className={`text-sm ${MUTED}`}>© {site.name} · {c.footer}</p>
        </div>
      </footer>
    </main>
  );
}
