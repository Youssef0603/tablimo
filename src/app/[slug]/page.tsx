import { menuTheme } from "@/lib/color";
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { preload } from "react-dom";
import { imageSrcSet, imageUrl } from "@/lib/images";
import { site } from "@/config/site";
import { dishPriceRange } from "@/lib/menu-seo";
import { getPublicMenu, listPublicSlugs } from "@/server/services/public-menu";
import { MenuView } from "./_components/MenuView";

// Statically generated on first visit, then served from the cache/CDN.
// Owner edits invalidate the `menu:{slug}` tag; hourly refresh rolls the menu of the day over.
export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    const slugs = await listPublicSlugs();
    return slugs.slice(0, 200).map((s) => ({ slug: s.slug }));
  } catch {
    return []; // DB unavailable at build time: pages are generated on first request instead.
  }
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const menu = await getPublicMenu(slug);
  if (!menu) return { title: "Menu introuvable", robots: { index: false } };
  const r = menu.restaurant;
  const topDishes = menu.categories.flatMap((c) => c.dishes).slice(0, 6).map((d) => d.name_fr).join(", ");
  const description = [r.tagline_fr, topDishes && `Au menu : ${topDishes}…`, r.address && `${r.address}, ${r.city}`].filter(Boolean).join(" · ");
  const title = `${r.name} — Menu`;
  return {
    title: { absolute: `${title} · ${site.name}` },
    description,
    alternates: { canonical: `/${r.slug}` },
    openGraph: { title, description, type: "website", url: `/${r.slug}`, siteName: site.name, locale: "fr_CI" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export async function generateViewport({ params }: Props): Promise<Viewport> {
  const { slug } = await params;
  const menu = await getPublicMenu(slug);
  const m = menu?.restaurant;
  const theme = menuTheme(m?.accent_color, m?.menu_theme === "dark" ? "dark" : "light", m?.menu_bg);
  return { themeColor: theme.background ?? (theme.mode === "dark" ? "#0c0c0e" : "#ffffff") };
}

export default async function RestaurantMenuPage({ params }: Props) {
  const { slug } = await params;
  const menu = await getPublicMenu(slug);
  if (!menu) notFound();
  const r = menu.restaurant;
  const theme = menuTheme(r.accent_color, r.menu_theme === "dark" ? "dark" : "light", r.menu_bg);
  // `theme.background` is rebuilt from parsed RGB values, so it is safe inside <style>.
  const pageBackground = theme.background || theme.mode === "dark" ? { color: theme.background ?? "#0c0c0e", mode: theme.mode } : null;
  // The cover photo is the largest element: start downloading it with the HTML, not after hydration.
  if (r.cover_path) {
    preload(imageUrl(r.cover_path, 800), { as: "image", fetchPriority: "high", imageSrcSet: imageSrcSet(r.cover_path, [400, 800, 1200]), imageSizes: "(min-width: 1024px) 1152px, (min-width: 672px) 672px, 100vw" });
  }
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: r.name,
    servesCuisine: r.cuisine ?? undefined,
    address: r.address ? { "@type": "PostalAddress", streetAddress: r.address, addressLocality: r.city, addressCountry: "CI" } : undefined,
    telephone: r.phone ?? undefined,
    url: `${site.url}/${r.slug}`,
    priceRange: dishPriceRange(menu),
    geo: r.latitude != null ? { "@type": "GeoCoordinates", latitude: r.latitude, longitude: r.longitude } : undefined,
    hasMenu: {
      "@type": "Menu",
      hasMenuSection: menu.categories.map((c) => ({
        "@type": "MenuSection",
        name: c.name_fr,
        hasMenuItem: c.dishes.map((d) => ({
          "@type": "MenuItem",
          name: d.name_fr,
          description: d.description_fr ?? undefined,
          offers: d.price_fcfa != null ? { "@type": "Offer", price: d.price_fcfa, priceCurrency: "XOF" } : undefined,
        })),
      })),
    },
  };
  return (
    <>
      {pageBackground && <style>{`html,body{background:${pageBackground.color};color-scheme:${pageBackground.mode}}`}</style>}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <MenuView menu={menu} renderedOn={new Date().toISOString().slice(0, 10)} />
    </>
  );
}
