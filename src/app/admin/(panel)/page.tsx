import Link from "next/link";
import { ButtonLink, EmptyState, fieldClass } from "@/components/ui";
import { IconPlus, IconSearch } from "@/components/icons";
import { cn } from "@/lib/cn";
import { formatCIPhone } from "@/lib/format";
import { requireAdminPage } from "@/server/services/admin";
import { AdminHeader, Badge } from "./ui";

const FILTERS = [
  { id: "all", label: "Tous" }, { id: "paid", label: "À jour" }, { id: "unpaid", label: "Impayés" }, { id: "expiring", label: "Expire sous 7 j" },
  { id: "unpublished", label: "Pas en ligne" }, { id: "suspended", label: "Suspendus" },
];
const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "—");
const nf = new Intl.NumberFormat("fr-FR");

type Row = { status: string; published: boolean; subscription_active: boolean };
function state(r: Row) {
  if (r.status === "suspended") return <Badge tone="red">Suspendu</Badge>;
  if (r.published && r.subscription_active) return <Badge tone="green">En ligne</Badge>;
  if (!r.subscription_active) return <Badge tone="amber">Impayé</Badge>;
  return <Badge tone="grey">Pas en ligne</Badge>;
}

export default async function AdminRestaurants({ searchParams }: { searchParams: Promise<{ q?: string; f?: string }> }) {
  const { supabase } = await requireAdminPage();
  const { q = "", f = "all" } = await searchParams;
  const [{ data: rows, error }, { data: all }] = await Promise.all([
    supabase.rpc("admin_list_restaurants", { p_query: q, p_filter: f }),
    supabase.rpc("admin_list_restaurants", { p_query: "", p_filter: "all" }),
  ]);
  if (error) throw error;
  const list = rows ?? [];
  const everyone = all ?? [];
  const soon = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const stats = [
    { label: "Restaurants", value: everyone.length, href: "/admin?f=all" },
    { label: "En ligne", value: everyone.filter((r) => r.published && r.subscription_active && r.status !== "suspended").length, href: "/admin?f=paid" },
    { label: "Impayés", value: everyone.filter((r) => !r.subscription_active).length, href: "/admin?f=unpaid" },
    { label: "Expirent sous 7 j", value: everyone.filter((r) => r.subscription_active && r.paid_until && r.paid_until <= soon).length, href: "/admin?f=expiring" },
  ];
  const link = (id: string) => `/admin/restaurants/${id}`;

  return (
    <>
      <AdminHeader title="Restaurants" subtitle="Créez, remplissez et mettez en ligne les menus de vos clients."
        actions={<ButtonLink href="/admin/restaurants/nouveau" icon={<IconPlus size={18} />}>Nouveau restaurant</ButtonLink>} />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="rounded-xl border border-line bg-surface p-4 hover:border-line-strong">
            <p className="text-sm text-ink-muted">{s.label}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{nf.format(s.value)}</p>
          </Link>
        ))}
      </div>

      <div className="rounded-xl border border-line bg-surface">
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center lg:justify-between">
          <nav aria-label="Filtres" className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1">
            {FILTERS.map((x) => (
              <Link key={x.id} href={`/admin?f=${x.id}${q ? `&q=${encodeURIComponent(q)}` : ""}`} aria-current={f === x.id ? "page" : undefined}
                className={cn("min-h-9 shrink-0 content-center rounded-lg px-3 text-sm font-semibold", f === x.id ? "bg-ink text-canvas" : "text-ink-muted hover:bg-surface-muted")}>
                {x.label}
              </Link>
            ))}
          </nav>
          <form role="search" className="relative lg:w-72">
            <label htmlFor="q" className="sr-only">Rechercher</label>
            <IconSearch size={18} className="pointer-events-none absolute top-1/2 start-3 -translate-y-1/2 text-ink-subtle" />
            <input id="q" name="q" defaultValue={q} placeholder="Nom, lien, téléphone…" type="search" className={cn(fieldClass, "min-h-10 ps-10")} />
            <input type="hidden" name="f" value={f} />
          </form>
        </div>

        {list.length === 0 ? (
          <EmptyState icon="🔍" title="Aucun restaurant" description={q ? "Essayez une autre recherche." : "Créez votre premier restaurant."} />
        ) : (
          <>
            {/* Desktop: table */}
            <table className="hidden w-full text-sm md:table">
              <thead>
                <tr className="text-start text-xs font-semibold tracking-wide text-ink-muted uppercase">
                  <th className="px-4 py-3 text-start">Restaurant</th>
                  <th className="px-4 py-3 text-start">Statut</th>
                  <th className="px-4 py-3 text-start">Payé jusqu&apos;au</th>
                  <th className="px-4 py-3 text-end">Plats</th>
                  <th className="px-4 py-3 text-end">Vues 7 j</th>
                  <th className="px-4 py-3 text-start">Propriétaire</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {list.map((r) => (
                  <tr key={r.id} className="group relative hover:bg-surface-muted">
                    <td className="px-4 py-3">
                      <Link href={link(r.id)} className="font-semibold after:absolute after:inset-0">{r.name}</Link>
                      <p className="text-ink-muted">/{r.slug}</p>
                    </td>
                    <td className="px-4 py-3">{state(r)}</td>
                    <td className="px-4 py-3 tabular-nums">{fmtDate(r.paid_until)}</td>
                    <td className="px-4 py-3 text-end tabular-nums">{r.dishes}</td>
                    <td className="px-4 py-3 text-end tabular-nums">{nf.format(r.views_7d)}</td>
                    <td className="px-4 py-3 text-ink-muted">{r.owner_phone ? formatCIPhone(r.owner_phone) : r.owner_email ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {/* Phone: list */}
            <ul className="divide-y divide-line md:hidden">
              {list.map((r) => (
                <li key={r.id}>
                  <Link href={link(r.id)} className="flex items-center justify-between gap-3 p-4 active:bg-surface-muted">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{r.name}</p>
                      <p className="text-sm text-ink-muted">{r.dishes} plats · payé jusqu&apos;au {fmtDate(r.paid_until)}</p>
                    </div>
                    {state(r)}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </>
  );
}
