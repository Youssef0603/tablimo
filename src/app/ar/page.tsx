import type { Metadata } from "next";
import { site } from "@/config/site";
import settings from "@/i18n/dict/settings";
import { planFeatures } from "@/lib/plans";
import { Landing } from "../_landing/Landing";

export const metadata: Metadata = {
  title: { absolute: `${site.name} — قائمة الطعام الرقمية لمطاعم أبيدجان` },
  description: "قائمتك على هاتف زبائنك بمسحة واحدة. صور، أسعار بالفرنك الإفريقي، طبق اليوم وطلبات عبر واتساب. بدون تطبيق.",
  alternates: { canonical: "/ar", languages: { fr: "/", en: "/en", ar: "/ar" } },
  openGraph: { locale: "ar" },
};

export const revalidate = 3600;

export default function HomeAr() {
  return <Landing locale="ar" features={(p) => planFeatures(p, settings.ar.plan.features)} />;
}
