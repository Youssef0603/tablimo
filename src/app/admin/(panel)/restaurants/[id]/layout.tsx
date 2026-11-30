import Link from "next/link";
import { IconChevronLeft, IconExternal } from "@/components/icons";
import { site } from "@/config/site";
import { UiLocaleRoot } from "@/i18n/client";
import { imageUrl } from "@/lib/images";
import { startSupportSession } from "@/server/actions/admin";
import { Badge } from "../../ui";
import { loadAdminRestaurant } from "./data";
import { RestaurantTabs } from "./tabs";

export default async function AdminRestaurantLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { r, paid, live } = await loadAdminRestaurant(id);
  const base = `/admin/restaurants/${id}`;
  return (
    // The admin works in French; the reused editors read their texts from this.
    <UiLocaleRoot locale="fr">
      <div>
        <div className="border-b border-line">
          <Link href="/admin" className="inline-flex items-center gap-1 text-sm font-medium text-ink-muted hover:text-ink"><IconChevronLeft size={16} /> Restaurants</Link>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              {r.logo_path ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imageUrl(r.logo_path, 400)} alt="" width={48} height={48} className="size-12 shrink-0 rounded-xl border border-line object-cover" />
              ) : (
                <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-xl text-lg font-bold text-white" style={{ background: r.accent_color }}>{r.name.charAt(0).toUpperCase()}</span>
              )}
              <div className="min-w-0">
                <h1 className="flex flex-wrap items-center gap-2.5 text-xl font-semibold tracking-tight">
                  <span className="truncate">{r.name}</span>
                  {r.status === "suspended" ? <Badge tone="red">Suspendu</Badge> : live ? <Badge tone="green">En ligne</Badge> : !paid ? <Badge tone="amber">Impayé</Badge> : <Badge tone="grey">Pas en ligne</Badge>}
                </h1>
                <p className="text-sm text-ink-muted" dir="ltr">{site.domain}/{r.slug}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <form action={startSupportSession.bind(null, id, "home")}>
                <button className="inline-flex h-9 items-center rounded-lg border border-line px-3.5 text-sm font-medium hover:bg-surface-muted" title="Ouvre l'espace du propriétaire (journalisé)">Vue propriétaire</button>
              </form>
              <a href={`/${r.slug}`} target="_blank" rel="noopener" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3.5 text-sm font-medium text-canvas hover:opacity-90">Voir le menu <IconExternal size={15} /></a>
            </div>
          </div>
          <div className="mt-4"><RestaurantTabs base={base} /></div>
        </div>
        <div className="pt-6 lg:pt-8">{children}</div>
      </div>
    </UiLocaleRoot>
  );
}
