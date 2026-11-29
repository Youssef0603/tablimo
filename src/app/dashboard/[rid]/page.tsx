import Link from "next/link";
import { IconBan, IconCheck, IconChevronRight, IconPlus, IconStar, IconTag } from "@/components/icons";
import { Card } from "@/components/ui";
import { site } from "@/config/site";
import { zonedParts } from "@/lib/hours";
import { getRestaurantContext, atLeast } from "@/server/services/restaurant-context";
import { CopyLink } from "./_components/CopyLink";
import { PublishToggle } from "./_components/PublishToggle";

export default async function DashboardHome({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { supabase, restaurant: r, role } = await getRestaurantContext(rid);
  const today = zonedParts(new Date(), r.timezone).isoDate;
  const weekAgo = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);

  const [{ count: dishCount }, { count: hoursCount }, { data: specials }, { data: views }, { count: soldOut }] = await Promise.all([
    supabase.from("dishes").select("*", { count: "exact", head: true }).eq("restaurant_id", rid),
    supabase.from("opening_hours").select("*", { count: "exact", head: true }).eq("restaurant_id", rid),
    supabase.from("daily_specials").select("title_fr").eq("restaurant_id", rid).eq("valid_on", today),
    supabase.from("daily_counters").select("day, count").eq("restaurant_id", rid).eq("metric", "menu_view").gte("day", weekAgo),
    supabase.from("dishes").select("*", { count: "exact", head: true }).eq("restaurant_id", rid).eq("available", false),
  ]);
  const viewsToday = (views ?? []).filter((v) => v.day === today).reduce((s, v) => s + v.count, 0);
  const viewsWeek = (views ?? []).reduce((s, v) => s + v.count, 0);

  const checklist = [
    { done: (dishCount ?? 0) > 0, label: "Ajouter vos plats", href: `/dashboard/${rid}/menu` },
    { done: Boolean(r.whatsapp), label: "Numéro WhatsApp", href: `/dashboard/${rid}/reglages/infos` },
    { done: Boolean(r.logo_path), label: "Logo et couleur", href: `/dashboard/${rid}/reglages/apparence` },
    { done: (hoursCount ?? 0) > 0, label: "Horaires d'ouverture", href: `/dashboard/${rid}/reglages/horaires` },
    { done: r.published, label: "Publier le menu", href: null },
  ];
  const setupDone = checklist.every((c) => c.done);
  const base = `/dashboard/${rid}`;

  const quick = [
    { href: `${base}/prix`, label: "Changer un prix", icon: IconTag },
    { href: `${base}/disponibilite`, label: "Marquer épuisé", icon: IconBan, badge: soldOut ? `${soldOut}` : undefined },
    { href: `${base}/menu-du-jour`, label: "Menu du jour", icon: IconStar, badge: specials?.length ? `${specials.length}` : undefined },
  ];

  return (
    <div className="flex flex-col gap-5">
      <h1 className="sr-only">Accueil — {r.name}</h1>

      <section aria-label="Actions rapides" className="grid grid-cols-3 gap-2">
        {quick.map(({ href, label, icon: Icon, badge }) => (
          <Link key={href} href={href} className="relative flex min-h-28 flex-col items-center justify-center gap-2 rounded-card border border-line/70 bg-surface p-2 text-center shadow-card active:scale-[0.98]">
            <span className="grid size-11 place-items-center rounded-full bg-accent-soft text-accent-text"><Icon size={22} /></span>
            <span className="text-sm font-bold leading-tight">{label}</span>
            {badge && <span className="absolute top-2 right-2 grid min-w-6 place-items-center rounded-full bg-accent px-1.5 text-xs font-bold text-on-accent">{badge}</span>}
          </Link>
        ))}
      </section>

      <Link href={`${base}/menu/plat/nouveau`} className="flex min-h-14 items-center justify-center gap-2 rounded-card bg-accent font-bold text-on-accent shadow-card active:scale-[0.99]">
        <IconPlus /> Ajouter un plat
      </Link>

      {!setupDone && (
        <Card className="p-4">
          <h2 className="text-lg font-bold">Bien démarrer</h2>
          <p className="text-sm text-ink-muted">{checklist.filter((c) => c.done).length} / {checklist.length} étapes terminées</p>
          <ul className="mt-3 flex flex-col">
            {checklist.map((c) => {
              const content = (
                <>
                  <span className={c.done ? "grid size-6 place-items-center rounded-full bg-success text-white" : "size-6 rounded-full border-2 border-line-strong"} aria-hidden>
                    {c.done && <IconCheck size={14} strokeWidth={3} />}
                  </span>
                  <span className={c.done ? "flex-1 text-ink-muted line-through" : "flex-1 font-semibold"}>{c.label}</span>
                  {c.href && !c.done && <IconChevronRight size={18} className="text-ink-subtle" />}
                </>
              );
              return (
                <li key={c.label}>
                  {c.href && !c.done ? (
                    <Link href={c.href} className="flex min-h-12 items-center gap-3">{content}</Link>
                  ) : (
                    <div className="flex min-h-12 items-center gap-3"><span className="sr-only">{c.done ? "Terminé : " : "À faire : "}</span>{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <Card className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-bold">{r.published ? "Votre menu est en ligne" : "Votre menu n'est pas encore en ligne"}</h2>
            <p className="text-sm text-ink-muted">{r.published ? "Vos clients peuvent le consulter." : "Publiez-le quand vous êtes prêt."}</p>
          </div>
          {atLeast(role, "manager") && <PublishToggle rid={rid} published={r.published} />}
        </div>
        <CopyLink url={`${site.url}/${r.slug}`} display={`${site.domain}/${r.slug}`} />
      </Card>

      <Link href={`${base}/stats`} className="block">
        <Card className="grid grid-cols-2 divide-x divide-line p-4">
          <div><p className="text-sm text-ink-muted">Vues aujourd&apos;hui</p><p className="text-2xl font-extrabold tabular-nums">{viewsToday}</p></div>
          <div className="pl-4"><p className="text-sm text-ink-muted">7 derniers jours</p><p className="text-2xl font-extrabold tabular-nums">{viewsWeek}</p></div>
        </Card>
      </Link>
    </div>
  );
}
