import Link from "next/link";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { IconChevronRight, IconClock, IconPin, IconCrown, IconInfo, IconLink, IconPalette, IconQr, IconUpload, IconUsers } from "@/components/icons";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { site } from "@/config/site";
import { LanguageSwitch } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { isPhoneAuthEmail } from "@/lib/auth-identity";
import { atLeast, getRestaurantContext } from "@/server/services/restaurant-context";

type Item = { href: string; label: string; hint: ReactNode; icon: ComponentType<SVGProps<SVGSVGElement> & { size?: number }>; min: "editor" | "manager" | "owner" };

export default async function SettingsPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const [{ restaurant: r, role, user }, t] = await Promise.all([getRestaurantContext(rid), getT()]);
  const s = t.settings.hub;
  const plan = r.plan as { name: string } | null;
  const base = `/dashboard/${rid}/reglages`;
  const items: Item[] = [
    { href: `${base}/infos`, label: s.info.label, hint: s.info.hint, icon: IconInfo, min: "manager" },
    { href: `${base}/apparence`, label: s.appearance.label, hint: s.appearance.hint, icon: IconPalette, min: "manager" },
    { href: `${base}/horaires`, label: s.hours.label, hint: s.hours.hint, icon: IconClock, min: "manager" },
    { href: `${base}/lien`, label: s.link.label, hint: <bdi dir="ltr">{site.domain}/{r.slug}</bdi>, icon: IconLink, min: "manager" },
    { href: `${base}/etablissements`, label: s.branches.label, hint: s.branches.hint, icon: IconPin, min: "manager" },
    { href: `/dashboard/${rid}/qr`, label: s.qr.label, hint: s.qr.hint, icon: IconQr, min: "editor" },
    { href: `${base}/import`, label: s.import.label, hint: s.import.hint, icon: IconUpload, min: "editor" },
    { href: `/dashboard/${rid}/equipe`, label: s.team.label, hint: s.team.hint, icon: IconUsers, min: "owner" },
    { href: `${base}/formule`, label: s.plan.label, hint: plan?.name ?? "", icon: IconCrown, min: "manager" },
    { href: `${base}/compte`, label: s.account.label, hint: s.account.hint, icon: IconUsers, min: "editor" },
  ];
  return (
    <>
      <PageHeader title={s.title} />
      <div className="mb-4 flex min-h-16 items-center justify-between gap-3 rounded-card bg-surface px-4 py-2 shadow-card">
        <span className="font-semibold">{t.lang.label}</span>
        <LanguageSwitch />
      </div>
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
        <p>{s.connected} {isPhoneAuthEmail(user.email) ? s.byPhone : <bdi dir="ltr">{user.email}</bdi>}</p>
        <form action="/auth/signout" method="post"><button className="min-h-11 font-semibold text-danger">{s.signOut}</button></form>
      </div>
    </>
  );
}
