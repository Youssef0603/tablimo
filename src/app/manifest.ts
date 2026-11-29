import type { MetadataRoute } from "next";
import { site } from "@/config/site";

/** Installable owner app (PWA). Diners never need to install anything. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${site.name} — Mon restaurant`,
    short_name: site.name,
    description: "Gérez votre menu, vos prix et vos plats du jour depuis votre téléphone.",
    lang: "fr",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f7f6f4",
    theme_color: "#c24a27",
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Changer un prix", url: "/dashboard?action=prix" },
      { name: "Menu du jour", url: "/dashboard?action=menu-du-jour" },
    ],
  };
}
