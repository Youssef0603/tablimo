import Link from "next/link";
import { notFound } from "next/navigation";
import { IconChevronLeft } from "@/components/icons";
import { requireAdminPage } from "@/server/services/admin";
import { AdminHeader } from "../../ui";
import { PlanEditor } from "../plans-editor";

/** "nouvelle" creates a plan, pre-filled from the default one. */
export default async function AdminPlan({ params }: { params: Promise<{ planId: string }> }) {
  const { planId } = await params;
  const { supabase } = await requireAdminPage();
  const isNew = planId === "nouvelle";
  const { data: plan } = isNew
    ? await supabase.from("plans").select("*").order("is_default", { ascending: false }).order("sort").limit(1).maybeSingle()
    : await supabase.from("plans").select("*").eq("id", planId).maybeSingle();
  if (!plan && !isNew) notFound();
  const { count } = await supabase.from("plans").select("*", { count: "exact", head: true });
  const base = {
    id: plan?.id ?? "", name: plan?.name ?? "", price_fcfa_monthly: plan?.price_fcfa_monthly ?? 0, active: plan?.active ?? true,
    sort: plan?.sort ?? 0, limits: (plan?.limits ?? {}) as Record<string, number>, features: (plan?.features ?? {}) as Record<string, boolean>,
  };
  const initial = isNew ? { ...base, id: "", name: "", price_fcfa_monthly: 0, active: true, sort: count ?? 0 } : base;
  return (
    <div className="max-w-4xl">
      <Link href="/admin/formules" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-ink-muted hover:text-ink"><IconChevronLeft size={16} /> Formules</Link>
      <AdminHeader eyebrow="Formule" title={isNew ? "Nouvelle formule" : plan!.name} subtitle={isNew ? "Pré-remplie avec les limites de la formule actuelle : ajustez ce qui change." : undefined} />
      <PlanEditor plan={initial} isNew={isNew} isDefault={!isNew && Boolean(plan?.is_default)} />
    </div>
  );
}
