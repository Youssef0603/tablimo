import Link from "next/link";
import { IconCheck, IconChevronRight } from "@/components/icons";
import { formatCIPhone } from "@/lib/format";
import { auditLabel } from "../../audit-labels";
import { getT } from "@/i18n/server";
import { Panel } from "../../ui";
import { OwnerAccess } from "./access";
import { loadAdminRestaurant, shortDate } from "./data";
import { OnlineToggle } from "./online";
import { adminRestaurantPath } from "../../paths";


export default async function AdminRestaurantOverview({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const { supabase, r, paid, paidUntil, live } = await loadAdminRestaurant(ref);
  const t = (await getT()).admin;
  const to = t.overview;
  const nf = new Intl.NumberFormat(t.intl);
  const id = r.id;
  const base = adminRestaurantPath(r);
  const weekAgo = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const [{ data: members }, { data: log }, { count: dishes }, { count: hours }, { data: counters }] = await Promise.all([
    supabase.from("memberships").select("user_id").eq("restaurant_id", id),
    supabase.from("audit_log").select("id, action, created_at").eq("restaurant_id", id).neq("action", "support.page_view").order("created_at", { ascending: false }).limit(8),
    supabase.from("dishes").select("*", { count: "exact", head: true }).eq("restaurant_id", id),
    supabase.from("opening_hours").select("*", { count: "exact", head: true }).eq("restaurant_id", id),
    supabase.from("daily_counters").select("metric, count").eq("restaurant_id", id).in("metric", ["menu_view", "whatsapp_tap"]).gte("day", weekAgo),
  ]);
  const { data: profiles } = await supabase.from("profiles").select("id, email, phone, full_name").in("id", (members ?? []).map((m) => m.user_id));
  const sum = (m: string) => (counters ?? []).filter((c) => c.metric === m).reduce((s, c) => s + c.count, 0);

  const kpis = [
    { label: to.kpis.views, value: nf.format(sum("menu_view")) },
    { label: to.kpis.orders, value: nf.format(sum("whatsapp_tap")) },
    { label: to.kpis.dishes, value: nf.format(dishes ?? 0) },
    { label: to.kpis.paidUntil, value: paidUntil ? shortDate(paidUntil, t.intl) : "—" },
  ];
  const steps = [
    { done: (dishes ?? 0) > 0, label: to.steps.dishes, href: `${base}/menu` },
    { done: Boolean(r.logo_path && r.cover_path), label: to.steps.look, href: `${base}/apparence` },
    { done: Boolean(r.whatsapp), label: to.steps.whatsapp, href: `${base}/infos` },
    { done: (hours ?? 0) > 0, label: to.steps.hours, href: `${base}/infos` },
    { done: paid, label: to.steps.payment, href: `${base}/abonnement` },
    { done: r.published, label: to.steps.publish, href: null },
  ];
  const done = steps.filter((s) => s.done).length;
  const reason = live ? to.reasons.live : r.status !== "active" ? to.reasons.suspended : !paid ? to.reasons.unpaid : to.reasons.off;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-xl border border-line bg-surface p-4">
            <p className="text-sm text-ink-muted">{k.label}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{k.value}</p>
          </div>
        ))}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-6">
          <Panel title={to.setup} description={to.stepsDone(done, steps.length)}>
            <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-surface-muted" aria-hidden><div className="h-full rounded-full bg-success" style={{ width: `${(done / steps.length) * 100}%` }} /></div>
            <ul className="-mx-5 divide-y divide-line border-t border-line">
              {steps.map((s) => {
                const inner = (
                  <>
                    <span className={s.done ? "grid size-5 place-items-center rounded-full bg-success text-white" : "size-5 rounded-full border-2 border-line-strong"} aria-hidden>{s.done && <IconCheck size={12} strokeWidth={3} />}</span>
                    <span className={s.done ? "flex-1 text-ink-muted" : "flex-1 font-medium"}>{s.label}<span className="sr-only">{s.done ? to.done : to.todo}</span></span>
                    {s.href && <IconChevronRight size={16} className="text-ink-subtle rtl:rotate-180" />}
                  </>
                );
                return <li key={s.label}>{s.href ? <Link href={s.href} className="flex items-center gap-3 px-5 py-3 text-sm hover:bg-surface-muted">{inner}</Link> : <div className="flex items-center gap-3 px-5 py-3 text-sm">{inner}</div>}</li>;
              })}
            </ul>
          </Panel>

          <Panel title={to.activity}>
            {(log ?? []).length === 0 ? <p className="text-sm text-ink-muted">{to.nothing}</p> : (
              <ul className="flex flex-col gap-2.5 text-sm">
                {log!.map((l) => (
                  <li key={l.id} className="flex items-baseline justify-between gap-4">
                    <span>{auditLabel(t, l.action)}</span>
                    <span className="shrink-0 text-ink-muted tabular-nums">{new Date(l.created_at).toLocaleString(t.intl, { dateStyle: "short", timeStyle: "short" })}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="flex flex-col gap-6">
          <Panel title={to.online}>
            <OnlineToggle rid={id} published={r.published} />
            <p role="status" className={live ? "mt-2 rounded-lg bg-success-soft px-3 py-2 text-sm font-medium text-success" : "mt-2 rounded-lg bg-warning-soft px-3 py-2 text-sm font-medium text-warning"}>{reason}</p>
          </Panel>
          <Panel title={to.access} description={to.accessHint}>
            {(profiles ?? []).length === 0 ? <p className="text-sm text-ink-muted">{to.noOwner} <Link href={`${base}/parametres`} className="font-medium text-ink underline">{t.sheet.tabs.settings}</Link>.</p> : (
              <ul className="flex flex-col gap-4">
                {profiles!.map((p) => (
                  <li key={p.id} className="flex flex-col gap-3">
                    <div className="text-sm"><p className="font-medium">{p.full_name || to.ownerFallback}</p><p className="text-ink-muted"><span dir="ltr">{p.phone ? formatCIPhone(p.phone) : p.email}</span></p></div>
                    <OwnerAccess rid={id} userId={p.id} restaurant={r.name} owner={{ email: p.email ?? null, phone: p.phone ?? null }} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
