import Link from "next/link";
import type { ComponentType, SVGProps } from "react";
import { IconChevronRight, IconClock, IconPin, IconCrown, IconInfo, IconLink, IconPalette, IconQr, IconUpload, IconUsers } from "@/components/icons";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { site } from "@/config/site";
import { isPhoneAuthEmail } from "@/lib/auth-identity";
import { atLeast, getRestaurantContext } from "@/server/services/restaurant-context";

type Item = { href: string; label: string; hint: string; icon: ComponentType<SVGProps<SVGSVGElement> & { size?: number }>; min: "editor" | "manager" | "owner" };

export default async function SettingsPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { restaurant: r, role, user } = await getRestaurantContext(rid);
  const plan = r.plan as { name: string } | null;
  const base = `/dashboard/${rid}/reglages`;
  const items: Item[] = [
    { href: `${base}/infos`, label: "Informations", hint: "Nom, adresse, téléphone, WhatsApp", icon: IconInfo, min: "manager" },
    { href: `${base}/apparence`, label: "Apparence", hint: "Logo, photo de couverture, couleur", icon: IconPalette, min: "manager" },
    { href: `${base}/horaires`, label: "Horaires", hint: "Jours et heures d'ouverture", icon: IconClock, min: "manager" },
    { href: `${base}/lien`, label: "Lien du menu", hint: `${site.domain}/${r.slug}`, icon: IconLink, min: "manager" },
    { href: `${base}/etablissements`, label: "Établissements", hint: "Vos différentes adresses", icon: IconPin, min: "manager" },
    { href: `/dashboard/${rid}/qr`, label: "QR codes", hint: "Imprimer les chevalets de table", icon: IconQr, min: "editor" },
    { href: `${base}/import`, label: "Importer un menu papier", hint: "Photo ou PDF de votre menu actuel", icon: IconUpload, min: "editor" },
    { href: `/dashboard/${rid}/equipe`, label: "Équipe", hint: "Inviter des collaborateurs", icon: IconUsers, min: "owner" },
    { href: `${base}/formule`, label: "Abonnement", hint: plan?.name ?? "", icon: IconCrown, min: "manager" },
    { href: `${base}/compte`, label: "Mon compte", hint: "Nom, mot de passe", icon: IconUsers, min: "editor" },
  ];
  return (
    <>
      <PageHeader title="Réglages" />
      <ul className="divide-y divide-line overflow-hidden rounded-card bg-surface shadow-card">
        {items.filter((i) => atLeast(role, i.min)).map(({ href, label, hint, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className="flex min-h-16 items-center gap-3 px-4 py-2 active:bg-surface-muted">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-muted text-ink"><Icon size={20} /></span>
              <span className="min-w-0 flex-1"><span className="block font-semibold">{label}</span><span className="block truncate text-sm text-ink-muted">{hint}</span></span>
              <IconChevronRight size={18} className="text-ink-subtle" />
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-col items-center gap-2 text-sm text-ink-muted">
        <p>Connecté : {isPhoneAuthEmail(user.email) ? "par téléphone" : user.email}</p>
        <form action="/auth/signout" method="post"><button className="min-h-11 font-semibold text-danger">Se déconnecter</button></form>
      </div>
    </>
  );
}
