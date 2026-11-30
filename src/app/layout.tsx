import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Arabic } from "next/font/google";
import { ClientMonitoring } from "@/components/app/ClientMonitoring";
import { site } from "@/config/site";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"], // covers French (é, è, ç, œ…); latin-ext would add ~80 KB
  display: "swap",
});

// Arabic glyphs: downloaded only when Arabic text is on the page (unicode-range), never preloaded.
const arabic = Noto_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} — Menus digitaux pour restaurants`, template: `%s · ${site.name}` },
  description: "Votre menu sur le téléphone de vos clients en un scan. Simple, rapide, sans application.",
  appleWebApp: { capable: true, title: site.name, statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${inter.variable} ${arabic.variable}`}>
      {/* Extensions (e.g. ColorZilla) add attributes to <body> before React loads; ignore those only. */}
      <body className="min-h-dvh antialiased" suppressHydrationWarning>
        {children}
        <ClientMonitoring />
      </body>
    </html>
  );
}
