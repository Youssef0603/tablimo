import Link from "next/link";
import { ButtonLink, Card, EmptyState, fieldClass } from "@/components/ui";
import { cn } from "@/lib/cn";
import { requireAdminPage } from "@/server/services/admin";

const FILTERS = [
  { id: "all", label: "Tous" }, { id: "paid", label: "À jour" }, { id: "unpaid", label: "Impayés" }, { id: "expiring", label: "Expire sous 7 j" },
  { id: "unpublished", label: "Non publiés" }, { id: "suspended", label: "Suspendus" },
];
const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleDateString("fr-CI", { day: "numeric", month: "short", year: "numeric" }) : "—");

export default async function AdminRestaurants({ searchParams }: { searchParams: Promise<{ q?: string; f?: string }> }) {
  const { supabase } = await requireAdminPage();
  const { q = "", f = "all" } = await searchParams;
  const { data: rows, error } = await supabase.rpc("admin_list_restaurants", { p_query: q, p_filter: f });
  if (error) throw error;
  const list = rows ?? [];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Restaurants <span className="text-ink-muted">({list.length})</span></h1>
        <ButtonLink href="/admin/restaurants/nouveau" size="sm">Créer</ButtonLink>
      </div>
      <form className="flex gap-2" role="search">
        <label htmlFor="q" className="sr-only">Rechercher</label>
        <input id="q" name="q" defaultValue={q} placeholder="Nom ou lien…" className={fieldClass} type="search" />
        <input type="hidden" name="f" value={f} />
        <button className="min-h-12 rounded-md bg-ink px-4 font-semibold text-white">Chercher</button>
      </form>
      <nav aria-label="Filtres" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {FILTERS.map((x) => (
          <Link key={x.id} href={`/admin?f=${x.id}${q ? `&q=${encodeURIComponent(q)}` : ""}`} aria-current={f === x.id ? "page" : undefined}
            className={cn("min-h-10 shrink-0 content-center rounded-full border px-4 text-sm font-semibold", f === x.id ? "border-ink bg-ink text-white" : "border-line bg-surface")}>
            {x.label}
          </Link>
        ))}
      </nav>
      {list.length === 0 ? <Card><EmptyState icon="🔍" title="Aucun restaurant" /></Card> : (
        <ul className="flex flex-col gap-2">
          {list.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/restaurants/${r.id}`} className="block">
                <Card className="flex flex-col gap-1 p-4 hover:border-line-strong">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-bold">{r.name}</p>
                    <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-bold", r.subscription_active ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>{r.plan_name} · {r.subscription_active ? "payé" : "impayé"}</span>
                  </div>
                  <p className="text-sm text-ink-muted">/{r.slug} · {r.owner_email ?? r.owner_phone ?? "sans propriétaire"}</p>
                  <p className="text-sm text-ink-muted">
                    {r.status === "suspended" ? <strong className="text-danger">Suspendu</strong> : r.published ? "En ligne" : "Non publié"}
                    {" · "}{r.dishes} plats · {r.views_7d} vues/7 j · payé jusqu&apos;au {fmtDate(r.paid_until)} · activité {fmtDate(r.menu_updated_at)}
                  </p>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
