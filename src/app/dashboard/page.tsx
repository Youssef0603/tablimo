import Link from "next/link";
import { redirect } from "next/navigation";
import { ButtonLink, Card, EmptyState } from "@/components/ui";
import { site, SUPPORT_WHATSAPP } from "@/config/site";
import { LanguageSwitch } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { isPhoneAuthEmail } from "@/lib/auth-identity";
import { whatsappUrl } from "@/lib/whatsapp";
import { requireSession } from "@/server/services/session";

export default async function DashboardHome({ searchParams }: { searchParams: Promise<{ liste?: string; action?: string }> }) {
  const { user, memberships, isPlatformAdmin } = await requireSession();
  const { liste, action } = await searchParams;
  const shortcut = action === "prix" || action === "menu-du-jour" ? `/${action}` : "";
  if (memberships.length === 1 && !liste && !isPlatformAdmin) redirect(`/dashboard/${memberships[0]!.restaurant!.id}${shortcut}`);
  const t = await getT();
  const who = isPhoneAuthEmail(user.email) ? "" : user.email ?? "";
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xl font-black tracking-tight">{site.name}<span className="text-brand">.</span></p>
          {who && <p dir="ltr" className="truncate text-start text-sm text-ink-muted">{who}</p>}
        </div>
        <form action="/auth/signout" method="post">
          <button className="min-h-11 rounded-full px-3 text-sm font-semibold text-ink-muted hover:bg-surface-muted">{t.list.signOut}</button>
        </form>
      </header>
      <LanguageSwitch className="self-start" />

      <h1 className="text-2xl font-extrabold">{t.list.title}</h1>

      {memberships.length === 0 ? (
        <Card>
          <EmptyState
            icon="🍽️"
            title={t.list.empty}
            description={t.list.emptyHint}
            action={<a href={whatsappUrl(SUPPORT_WHATSAPP, "Bonjour Tablimo ! Je souhaite un menu digital.")} className="flex h-12 items-center rounded-full bg-whatsapp px-6 font-bold text-white">{t.list.contact}</a>}
          />
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {memberships.map(({ role, restaurant: r }) => (
            <li key={r!.id}>
              <Card className="flex items-center gap-3 p-4">
                <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-xl text-lg font-extrabold text-white" style={{ background: r!.accent_color }}>
                  {r!.name.charAt(0)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{r!.name}</p>
                  <p className="text-sm text-ink-muted">{t.roles[role]} · {r!.published ? t.list.online : t.list.draft}</p>
                </div>
                <Link href={`/dashboard/${r!.id}`} className="min-h-11 content-center rounded-full px-3 text-sm font-semibold text-accent-text hover:bg-accent-soft">
                  {t.list.manage}
                </Link>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {isPlatformAdmin && <ButtonLink href="/admin" variant="secondary" block>{t.list.admin}</ButtonLink>}
    </main>
  );
}
