import Link from "next/link";
import { IconBan, IconChart, IconCheck, IconChevronRight, IconPlus, IconQr, IconStar, IconTag } from "@/components/icons";
import { Card } from "@/components/ui";
import { site } from "@/config/site";
import { zonedParts } from "@/lib/hours";
import { imageUrl } from "@/lib/images";
import { getT, getUiLocale } from "@/i18n/server";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { frDate, loadSubscription } from "@/server/services/subscription";
import { getActiveBranch } from "@/server/services/branches";
import { branchMenuPath } from "@/lib/branch-menu";
import { CopyLink } from "./_components/CopyLink";

const nf = new Intl.NumberFormat("fr-FR");

export default async function DashboardHome({ params }: { params: Promise<{ rid: string }> }) {
  const { rid: ref } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const { supabase, restaurant: r, user, isPlatformAdmin } = await getRestaurantContext(rid);
  const [t, locale] = await Promise.all([getT(), getUiLocale()]);
  const h = t.menuEditor.home;
  const today = zonedParts(new Date(), r.timezone).isoDate;
  const weekAgo = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  // Several locations: the home screen shows the location picked at the top (link, views, sold out, dishes of the day).
  const loc = await getActiveBranch(supabase, rid);
  const countersQ = supabase.from("daily_counters").select("day, metric, count").eq("restaurant_id", rid).in("metric", ["menu_view", "whatsapp_tap"]).gte("day", weekAgo);
  const specialsQ = supabase.from("daily_specials").select("title_fr").eq("restaurant_id", rid).eq("valid_on", today);

  const [{ count: dishCount }, { count: hoursCount }, { data: specials }, { data: counters }, { count: soldOut }, { data: profile }, subState] = await Promise.all([
    supabase.from("dishes").select("*", { count: "exact", head: true }).eq("restaurant_id", rid),
    supabase.from("opening_hours").select("*", { count: "exact", head: true }).eq("restaurant_id", rid),
    loc.multi ? specialsQ.or(`branch_id.is.null,branch_id.eq.${loc.active.id}`) : specialsQ,
    loc.multi ? countersQ.eq("branch_slug", loc.other ? loc.other.slug : "") : countersQ,
    supabase.from("dishes").select("*", { count: "exact", head: true }).eq("restaurant_id", rid).eq("available", false),
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    loadSubscription(supabase, rid),
  ]);
  // Sold out at this location: its own "sold out" changes, plus dishes sold out everywhere that it hasn't re-opened.
  let soldOutHere = soldOut ?? 0;
  if (loc.multi) {
    const [{ data: ov }, { data: offAll }] = await Promise.all([
      supabase.from("branch_dish_overrides").select("dish_id, available, hidden").eq("restaurant_id", rid).eq("branch_id", loc.active.id),
      supabase.from("dishes").select("id").eq("restaurant_id", rid).eq("available", false),
    ]);
    const o = new Map((ov ?? []).map((x) => [x.dish_id, x]));
    const off = new Set((offAll ?? []).map((d) => d.id));
    soldOutHere = (ov ?? []).filter((x) => !x.hidden && x.available === false && !off.has(x.dish_id)).length
      + [...off].filter((id) => !o.get(id)?.hidden && o.get(id)?.available !== true).length;
  }
  const live = r.published && r.status === "active";
  const sum = (metric: string, day?: string) => (counters ?? []).filter((c) => c.metric === metric && (!day || c.day === day)).reduce((s, c) => s + c.count, 0);

  const checklist = [
    { done: (dishCount ?? 0) > 0, label: h.stepDishes, href: `${dash}/menu` },
    { done: Boolean(r.whatsapp), label: h.stepWhatsapp, href: `${dash}/reglages/infos` },
    { done: Boolean(r.logo_path && r.cover_path), label: h.stepBranding, href: `${dash}/reglages/apparence` },
    { done: (hoursCount ?? 0) > 0, label: h.stepHours, href: `${dash}/reglages/horaires` },
    { done: r.published, label: h.stepPublish, href: null },
  ];
  const setupDone = checklist.every((c) => c.done);
  const base = `${dash}`;
  const fmtDate = (iso: string) => locale === "fr"
    ? frDate(iso)
    : new Date(`${iso}T00:00:00Z`).toLocaleDateString(locale === "ar" ? "ar-u-nu-latn" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const firstName = profile?.full_name?.split(" ")[0];
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: r.timezone }).format(new Date()));

  const quick = [
    { href: `${base}/prix`, label: h.changePrice, icon: IconTag, tint: "bg-[#fff1e8] text-[#b4501f]" },
    { href: `${base}/disponibilite`, label: h.soldOut, icon: IconBan, tint: "bg-[#fdecec] text-[#b42318]", badge: soldOutHere ? `${soldOutHere}` : undefined },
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
                {live ? h.online : h.draft}
              </p>
              <p className="text-lg font-extrabold">{live ? h.liveTitle : h.notLiveTitle}</p>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-3 p-4">
          {/* Payment reminder only when it matters: expiring within 5 days, or expired. Never paid = handled by the admin, no button. */}
          {subState.paid_until && (!subState.active || (subState.daysLeft != null && subState.daysLeft <= 5)) && (
            <Link href={`${base}/reglages/formule`} className="rounded-md bg-warning-soft p-3 text-sm font-semibold text-warning">
              {subState.in_grace || !subState.active ? h.subExpired : h.subExpiresOn(fmtDate(subState.paid_until))}{h.renewNow}
            </Link>
          )}
          <CopyLink url={`${site.url}${branchMenuPath(r.slug, loc.active)}`} display={`${site.domain}${branchMenuPath(r.slug, loc.active)}`} />
        </div>
      </Card>

      <section aria-label={h.quickActions} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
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

      {isPlatformAdmin && !setupDone && (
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
