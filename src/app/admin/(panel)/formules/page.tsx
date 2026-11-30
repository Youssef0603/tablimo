import Link from "next/link";
import { ButtonLink, EmptyState } from "@/components/ui";
import { IconChevronRight, IconPlus } from "@/components/icons";
import { formatFCFA } from "@/lib/format";
import { requireAdminPage } from "@/server/services/admin";
import { AdminHeader, Badge } from "../ui";

export default async function AdminPlans() {
  const { supabase } = await requireAdminPage();
  const [{ data: plans }, { data: restaurants }] = await Promise.all([
    supabase.from("plans").select("id, name, price_fcfa_monthly, active, is_default").order("sort").order("price_fcfa_monthly"),
    supabase.from("restaurants").select("plan_id"),
  ]);
  const count = (id: string) => (restaurants ?? []).filter((r) => r.plan_id === id).length;
  return (
    <div className="max-w-4xl">
      <AdminHeader title="Formules" subtitle="Le prix et le contenu des abonnements. Les changements s'appliquent tout de suite."
        actions={<ButtonLink href="/admin/formules/nouvelle" icon={<IconPlus size={18} />}>Nouvelle formule</ButtonLink>} />
      {(plans ?? []).length === 0 ? (
        <div className="rounded-xl border border-line bg-surface"><EmptyState icon="💳" title="Aucune formule" /></div>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {plans!.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/formules/${p.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-surface-muted">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">{p.name}
                    {p.is_default && <Badge tone="grey">Par défaut</Badge>}
                    {!p.active && <Badge tone="amber">Désactivée</Badge>}
                  </p>
                  <p className="text-sm text-ink-muted">{count(p.id)} restaurant{count(p.id) > 1 ? "s" : ""}</p>
                </div>
                <p className="font-semibold tabular-nums">{formatFCFA(p.price_fcfa_monthly)}<span className="text-sm font-normal text-ink-muted"> / mois</span></p>
                <IconChevronRight size={18} className="text-ink-subtle" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
