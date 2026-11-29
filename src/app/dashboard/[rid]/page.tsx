import Link from "next/link";
import { IconBan, IconChart, IconCheck, IconChevronRight, IconPlus, IconQr, IconStar, IconTag } from "@/components/icons";
import { Card } from "@/components/ui";
import { site } from "@/config/site";
import { zonedParts } from "@/lib/hours";
import { imageUrl } from "@/lib/images";
import { formatFCFA } from "@/lib/format";
import { getT, getUiLocale } from "@/i18n/server";
import { getRestaurantContext, atLeast } from "@/server/services/restaurant-context";
import { frDate, loadSubscription } from "@/server/services/subscription";
import { CopyLink } from "./_components/CopyLink";
import { PublishToggle } from "./_components/PublishToggle";

const nf = new Intl.NumberFormat("fr-FR");

export default async function DashboardHome({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { supabase, restaurant: r, role, user } = await getRestaurantContext(rid);
  const [t, locale] = await Promise.all([getT(), getUiLocale()]);
  const h = t.menuEditor.home;
  const today = zonedParts(new Date(), r.timezone).isoDate;
  const weekAgo = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);

  const [{ count: dishCount }, { count: hoursCount }, { data: specials }, { data: counters }, { count: soldOut }, { data: profile }, subState, { data: cheapest }] = await Promise.all([
    supabase.from("dishes").select("*", { count: "exact", head: true }).eq("restaurant_id", rid),
    supabase.from("opening_hours").select("*", { count: "exact", head: true }).eq("restaurant_id", rid),
    supabase.from("daily_specials").select("title_fr").eq("restaurant_id", rid).eq("valid_on", today),
    supabase.from("daily_counters").select("day, metric, count").eq("restaurant_id", rid).in("metric", ["menu_view", "whatsapp_tap"]).gte("day", weekAgo),
    supabase.from("dishes").select("*", { count: "exact", head: true }).eq("restaurant_id", rid).eq("available", false),
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    loadSubscription(supabase, rid),
    supabase.from("plans").select("price_fcfa_monthly").eq("active", true).order("price_fcfa_monthly").limit(1).maybeSingle(),
  ]);
  const live = r.published && subState.active;
  const sum = (metric: string, day?: string) => (counters ?? []).filter((c) => c.metric === metric && (!day || c.day === day)).reduce((s, c) => s + c.count, 0);

  const checklist = [
    { done: (dishCount ?? 0) > 0, label: h.stepDishes, href: `/dashboard/${rid}/menu` },
    { done: Boolean(r.whatsapp), label: h.stepWhatsapp, href: `/dashboard/${rid}/reglages/infos` },
    { done: Boolean(r.logo_path && r.cover_path), label: h.stepBranding, href: `/dashboard/${rid}/reglages/apparence` },
    { done: (hoursCount ?? 0) > 0, label: h.stepHours, href: `/dashboard/${rid}/reglages/horaires` },
    { done: subState.active, label: h.stepSubscription, href: `/dashboard/${rid}/reglages/formule` },
    { done: r.published, label: h.stepPublish, href: null },
  ];
  const setupDone = checklist.every((c) => c.done);
  const base = `/dashboard/${rid}`;
  const fmtDate = (iso: string) => locale === "ar"
    ? new Date(`${iso}T00:00:00Z`).toLocaleDateString("ar-u-nu-latn", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    : frDate(iso);
  const firstName = profile?.full_name?.split(" ")[0];
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: r.timezone }).format(new Date()));

  const quick = [
    { href: `${base}/prix`, label: h.changePrice, icon: IconTag, tint: "bg-[#fff1e8] text-[#b4501f]" },
    { href: `${base}/disponibilite`, label: h.soldOut, icon: IconBan, tint: "bg-[#fdecec] text-[#b42318]", badge: soldOut ? `${soldOut}` : undefined },
    { href: `${base}/menu-du-jour`, label: h.specials, icon: IconStar, tint: "bg-[#fff6db] text-[#8a5a00]", badge: specials?.length ? `${specials.length}` : undefined },
    { href: `${base}/qr`, label: h.qr, icon: IconQr, tint: "bg-[#e9f0ff] text-[#2453b8]" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[26px] font-extrabold">{hour < 12 ? h.morning : hour < 18 ? h.afternoon : h.evening}{firstName ? ` ${firstName}` : ""} 👋</h1>

      {/* Live menu card */}
      <Card className="overflow-hidden">
        <div className="relative h-36 bg-accent" style={{ background: r.cover_path ? undefined : r.accent_color }}>
          {r.cover_path && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl(r.cover_path, 800)} alt="" className="absolute inset-0 size-full object-cover" />
          )}
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/70 to-black/0" />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-white">
            <div>
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <span className={live ? "size-2 rounded-full bg-[#4ade80]" : "size-2 rounded-full bg-white/60"} aria-hidden />
                {live ? h.online : !subState.active ? h.offline : h.draft}
              </p>
              <p className="text-lg font-extrabold">{live ? h.liveTitle : h.notLiveTitle}</p>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-3 p-4">
          {!subState.active && (
            <Link href={`${base}/reglages/formule`} className="flex h-13 items-center justify-center rounded-full bg-ink px-5 text-base font-bold text-canvas">
              {h.activate}{cheapest ? h.fromPerMonth(formatFCFA(cheapest.price_fcfa_monthly)) : ""}
            </Link>
          )}
          {subState.active && subState.daysLeft != null && subState.daysLeft <= 5 && (
            <Link href={`${base}/reglages/formule`} className="rounded-md bg-warning-soft p-3 text-sm font-semibold text-warning">
              {subState.in_grace ? h.subExpired : h.subExpiresOn(fmtDate(subState.paid_until!))}{h.renewNow}
            </Link>
          )}
          <CopyLink url={`${site.url}/${r.slug}`} display={`${site.domain}/${r.slug}`} />
          {atLeast(role, "manager") && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-[15px] font-semibold">{t.menuOnline}</span>
              <PublishToggle rid={rid} published={r.published} />
            </div>
          )}
        </div>
      </Card>

      <section aria-label={h.quickActions} className="grid grid-cols-2 gap-3">
        {quick.map(({ href, label, icon: Icon, tint, badge }) => (
          <Link key={href} href={href} className="relative flex min-h-24 flex-col justify-between gap-3 rounded-card bg-surface p-4 shadow-card active:scale-[0.98]">
            <span className={`grid size-10 place-items-center rounded-full ${tint}`}><Icon size={20} /></span>
            <span className="text-[15px] leading-tight font-bold">{label}</span>
            {badge && <span className="absolute top-3 end-3 grid h-6 min-w-6 place-items-center rounded-full bg-ink px-1.5 text-xs font-bold text-canvas">{badge}</span>}
          </Link>
        ))}
      </section>

      <Link href={`${base}/menu/plat/nouveau`} className="flex h-14 items-center justify-center gap-2 rounded-full bg-accent text-[17px] font-bold text-on-accent active:scale-[0.99]">
        <IconPlus size={22} strokeWidth={2.6} /> {h.addDish}
      </Link>

      <Link href={`${base}/stats`} className="block">
        <Card className="flex items-center gap-4 p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-muted"><IconChart size={20} /></span>
          <div className="grid flex-1 grid-cols-3 gap-2">
            <div><p className="text-xl font-extrabold tabular-nums">{nf.format(sum("menu_view", today))}</p><p className="text-xs text-ink-muted">{h.viewsToday}</p></div>
            <div><p className="text-xl font-extrabold tabular-nums">{nf.format(sum("menu_view"))}</p><p className="text-xs text-ink-muted">{h.last7Days}</p></div>
            <div><p className="text-xl font-extrabold tabular-nums">{nf.format(sum("whatsapp_tap"))}</p><p className="text-xs text-ink-muted">{h.waOrders}</p></div>
          </div>
          <IconChevronRight size={18} className="text-ink-subtle" />
        </Card>
      </Link>

      {!setupDone && (
        <Card className="p-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-bold">{h.checklistTitle}</h2>
            <span className="text-sm font-semibold text-ink-muted">{checklist.filter((c) => c.done).length}/{checklist.length}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-muted" aria-hidden>
            <div className="h-full rounded-full bg-success" style={{ width: `${(checklist.filter((c) => c.done).length / checklist.length) * 100}%` }} />
          </div>
          <ul className="mt-2 flex flex-col">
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
                    <div className="flex min-h-12 items-center gap-3"><span className="sr-only">{c.done ? h.stepDone : h.stepTodo}</span>{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
