import type { Metadata } from "next";
import { site } from "@/config/site";
import { Landing } from "./_landing/Landing";

export const metadata: Metadata = {
  title: { absolute: `${site.name} — Le menu digital des restaurants d'Abidjan` },
  description: "Votre menu sur le téléphone de vos clients en un scan. Photos, prix en FCFA, menu du jour et commandes WhatsApp. Sans application.",
  alternates: { canonical: "/", languages: { fr: "/", en: "/en", ar: "/ar" } },
};

export const revalidate = 3600;

export default function Home() {
  return <Landing locale="fr" />;
}
