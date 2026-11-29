import Link from "next/link";
import { redirect } from "next/navigation";
import { ButtonLink, Card, EmptyState } from "@/components/ui";
import { site } from "@/config/site";
import { requireSession } from "@/server/services/session";

const roleLabel = { owner: "Propriétaire", manager: "Gérant", editor: "Éditeur" } as const;

export default async function DashboardHome({ searchParams }: { searchParams: Promise<{ liste?: string; action?: string }> }) {
  const { user, memberships, isPlatformAdmin } = await requireSession();
  const { liste, action } = await searchParams;
  const shortcut = action === "prix" || action === "menu-du-jour" ? `/${action}` : "";
  if (memberships.length === 1 && !liste && !isPlatformAdmin) redirect(`/dashboard/${memberships[0]!.restaurant!.id}${shortcut}`);
  const who = user.email ?? user.phone ?? "";
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-bold uppercase tracking-wider text-brand-ink">{site.name}</p>
          <p className="truncate text-sm text-ink-muted">{who}</p>
        </div>
        <form action="/auth/signout" method="post">
          <button className="min-h-11 rounded-md px-3 text-sm font-semibold text-ink-muted hover:bg-surface-muted">Déconnexion</button>
        </form>
      </header>

      <h1 className="text-2xl font-extrabold">Mes restaurants</h1>

      {memberships.length === 0 ? (
        <Card>
          <EmptyState
            icon="🍽️"
            title="Aucun restaurant pour l'instant"
            description="Créez votre restaurant et publiez votre menu en quelques minutes."
            action={<ButtonLink href="/dashboard/nouveau">Créer mon restaurant</ButtonLink>}
          />
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {memberships.map(({ role, restaurant: r }) => (
            <li key={r!.id}>
              <Card className="flex items-center gap-3 p-4">
                <span
                  aria-hidden
                  className="grid size-12 shrink-0 place-items-center rounded-md text-lg font-extrabold text-white"
                  style={{ background: r!.accent_color }}
                >
                  {r!.name.charAt(0)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{r!.name}</p>
                  <p className="text-sm text-ink-muted">
                    {roleLabel[role]} · {r!.published ? "En ligne" : "Brouillon"}
                  </p>
                </div>
                <Link href={`/dashboard/${r!.id}`} className="min-h-11 content-center rounded-md px-3 text-sm font-semibold text-accent-text hover:bg-accent-soft">
                  Gérer
                </Link>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {memberships.length > 0 && <ButtonLink href="/dashboard/nouveau" variant="secondary" block>Ajouter un autre restaurant</ButtonLink>}
      {isPlatformAdmin && <ButtonLink href="/admin" variant="secondary" block>Administration de la plateforme</ButtonLink>}
    </main>
  );
}
