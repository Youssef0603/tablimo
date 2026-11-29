import type { Metadata } from "next";
import Link from "next/link";
import { IconChevronRight, IconQr, IconStar, IconTag, IconWhatsApp } from "@/components/icons";
import { ButtonLink, Card } from "@/components/ui";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: { absolute: `${site.name} — Le menu digital des restaurants d'Abidjan` },
  description: "Votre menu sur le téléphone de vos clients en un scan. Sans application. Changez vos prix en quelques secondes. Commandes sur WhatsApp.",
  alternates: { canonical: "/" },
};

const FEATURES = [
  { icon: IconQr, title: "Un scan, et le menu s'affiche", text: "Pas d'application à installer, pas de compte. Même sur un petit téléphone en 3G." },
  { icon: IconTag, title: "Prix et plats modifiés en 5 secondes", text: "Un plat épuisé ? Un nouveau prix ? Changez-le depuis votre téléphone, c'est en ligne tout de suite." },
  { icon: IconWhatsApp, title: "Commandes sur WhatsApp", text: "Vos clients choisissent leurs plats et vous envoient la commande sur votre WhatsApp." },
  { icon: IconStar, title: "Menu du jour mis en avant", text: "Votre formule du jour s'affiche en haut du menu, avec photo et prix en FCFA." },
];

const DEMOS = [
  { slug: "chez-tantie-awa", name: "Chez Tantie Awa", kind: "Maquis · Marcory", color: "#D35400" },
  { slug: "le-cedre", name: "Le Cèdre", kind: "Libanais · Zone 4", color: "#1F6F50" },
  { slug: "cafe-du-plateau", name: "Café du Plateau", kind: "Café · Plateau", color: "#6B4226" },
];

export default function Home() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-10 px-5 pt-10 pb-16">
      <header className="flex items-center justify-between">
        <span className="text-xl font-extrabold tracking-tight text-brand-ink">{site.name}</span>
        <Link href="/connexion" className="min-h-11 content-center rounded-md px-3 text-sm font-semibold">Se connecter</Link>
      </header>

      <section className="flex flex-col gap-5">
        <h1 className="text-3xl font-extrabold tracking-tight text-balance">Votre menu sur le téléphone de vos clients, en un scan.</h1>
        <p className="text-lg text-ink-muted">Pour les maquis, restaurants, cafés et lounges d&apos;Abidjan. Créez votre menu en 10 minutes, imprimez vos QR codes, c&apos;est prêt.</p>
        <div className="flex flex-col gap-3">
          <ButtonLink href="/connexion?next=%2Fdashboard%2Fnouveau" size="lg" block>Créer mon menu gratuitement</ButtonLink>
          <ButtonLink href="/chez-tantie-awa" variant="secondary" size="lg" block>Voir un menu exemple</ButtonLink>
        </div>
        <p className="text-sm text-ink-muted">Gratuit pour commencer · Sans engagement · Paiement par Wave ou Orange Money</p>
      </section>

      <section aria-labelledby="features" className="flex flex-col gap-3">
        <h2 id="features" className="sr-only">Fonctionnalités</h2>
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <Card key={title} className="flex gap-4 p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-text"><Icon size={22} /></span>
            <div>
              <h3 className="font-bold">{title}</h3>
              <p className="text-sm text-ink-muted">{text}</p>
            </div>
          </Card>
        ))}
      </section>

      <section aria-labelledby="demos" className="flex flex-col gap-3">
        <h2 id="demos" className="text-xl font-extrabold">Ils sont déjà en ligne</h2>
        <ul className="flex flex-col gap-2">
          {DEMOS.map((d) => (
            <li key={d.slug}>
              <Link href={`/${d.slug}`} className="flex min-h-16 items-center gap-3 rounded-card border border-line/70 bg-surface px-4 shadow-card">
                <span aria-hidden className="grid size-10 place-items-center rounded-md font-extrabold text-white" style={{ background: d.color }}>{d.name.charAt(0)}</span>
                <span className="flex-1"><span className="block font-bold">{d.name}</span><span className="block text-sm text-ink-muted">{d.kind}</span></span>
                <IconChevronRight className="text-ink-subtle" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <footer className="border-t border-line pt-6 text-sm text-ink-muted">
        © {site.name} · Abidjan, Côte d&apos;Ivoire
      </footer>
    </main>
  );
}
