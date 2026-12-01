"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Button, ButtonLink, EmptyState } from "@/components/ui";
import { UI_LOCALE_COOKIE } from "@/config/site";

type L = "fr" | "en" | "ar";

const TEXT = {
  notFound: {
    fr: ["Page introuvable", "Le lien est peut-être incorrect.", "Accueil"],
    en: ["Page not found", "The link may be wrong.", "Home"],
    ar: ["الصفحة غير موجودة", "ربما يكون الرابط غير صحيح.", "الرئيسية"],
  },
  menuNotFound: {
    fr: ["Ce menu est introuvable", "Le lien est peut-être incorrect, ou le restaurant n'a pas encore publié son menu.", "Retour à l'accueil"],
    en: ["This menu can't be found", "The link may be wrong, or the restaurant hasn't published its menu yet.", "Back to home"],
    ar: ["هذه القائمة غير موجودة", "ربما يكون الرابط غير صحيح، أو لم ينشر المطعم قائمته بعد.", "العودة إلى الرئيسية"],
  },
  offline: {
    fr: ["Vous êtes hors ligne", "Vérifiez votre connexion internet. Les menus déjà consultés restent disponibles.", ""],
    en: ["You're offline", "Check your internet connection. Menus you've already opened are still available.", ""],
    ar: ["أنت غير متصل", "تحقق من اتصالك بالإنترنت. القوائم التي فتحتها سابقاً تبقى متاحة.", ""],
  },
  error: {
    fr: ["Une erreur est survenue", "Vérifiez votre connexion internet puis réessayez. Si le problème continue, contactez-nous.", "Réessayer"],
    en: ["Something went wrong", "Check your internet connection and try again. If the problem continues, contact us.", "Try again"],
    ar: ["حدث خطأ", "تحقق من اتصالك بالإنترنت وحاول مجدداً. إذا استمرت المشكلة، تواصل معنا.", "إعادة المحاولة"],
  },
  menuError: {
    fr: ["Le menu n'a pas pu se charger", "Vérifiez votre connexion internet puis réessayez.", "Réessayer"],
    en: ["The menu couldn't load", "Check your internet connection and try again.", "Try again"],
    ar: ["تعذّر تحميل القائمة", "تحقق من اتصالك بالإنترنت وحاول مجدداً.", "إعادة المحاولة"],
  },
} satisfies Record<string, Record<L, [string, string, string]>>;

export type StatusKind = keyof typeof TEXT;

/**
 * These pages are cached and shared by everyone, so the language is chosen on the phone:
 * ?lang=, then the language picked on a menu, then the dashboard language, then the phone's language.
 */
export function useClientLocale(): L {
  const [l, setL] = useState<L>("fr");
  useEffect(() => {
    const ok = (v: string | null | undefined): v is L => v === "fr" || v === "en" || v === "ar";
    const fromUrl = new URLSearchParams(window.location.search).get("lang");
    let saved: string | null = null;
    try { saved = localStorage.getItem("tablimo:locale"); } catch { /* storage blocked */ }
    const cookie = document.cookie.split("; ").find((c) => c.startsWith(`${UI_LOCALE_COOKIE}=`))?.split("=")[1];
    const phone = navigator.language.slice(0, 2);
    const next = [fromUrl, saved, cookie, phone].find(ok) ?? "fr";
    setL(next);
  }, []);
  return l;
}

export function statusText(kind: StatusKind, l: L) {
  const [title, description, action] = TEXT[kind][l];
  return { title, description, action };
}

export function StatusPage({ kind, icon, tone, onRetry, home }: { kind: StatusKind; icon: ReactNode; tone?: "danger"; onRetry?: () => void; home?: boolean }) {
  const l = useClientLocale();
  const { title, description, action } = statusText(kind, l);
  return (
    <main dir={l === "ar" ? "rtl" : "ltr"} lang={l} className="mx-auto flex min-h-dvh max-w-md items-center px-4">
      <EmptyState tone={tone} icon={icon} title={title} description={description}
        action={onRetry ? <Button onClick={onRetry}>{action}</Button> : home ? <ButtonLink href={l === "fr" ? "/" : `/${l}`} variant="secondary">{action}</ButtonLink> : undefined} />
    </main>
  );
}
