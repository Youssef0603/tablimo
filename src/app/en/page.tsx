import type { Metadata } from "next";
import { site } from "@/config/site";
import settings from "@/i18n/dict/settings";
import { planFeatures } from "@/lib/plans";
import { Landing } from "../_landing/Landing";

export const metadata: Metadata = {
  title: { absolute: `${site.name} — Digital menus for restaurants in Abidjan` },
  description: "Your menu on your customers' phones in one scan. Photos, prices in FCFA, menu of the day and WhatsApp orders. No app.",
  alternates: { canonical: "/en", languages: { fr: "/", en: "/en", ar: "/ar" } },
  openGraph: { locale: "en" },
};

export const revalidate = 3600;

export default function HomeEn() {
  return <Landing locale="en" features={(p) => planFeatures(p, settings.en.plan.features)} />;
}
