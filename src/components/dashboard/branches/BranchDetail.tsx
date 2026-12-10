"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { IconChevronRight } from "@/components/icons";
import { Button, Card, Input, Toggle } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { HoursForm } from "@/app/dashboard/[rid]/reglages/horaires/form";
import { useT } from "@/i18n/client";
import { formatCIPhone } from "@/lib/format";
import { deleteBranch, saveBranch } from "@/server/actions/branches";
import { setOpeningHours } from "@/server/actions/restaurant";
import type { BranchPageData } from "@/server/services/branches";
import { BranchMenu } from "./BranchMenu";

/** One location: details, opening hours, and this location's dish changes. Used by the owner dashboard and the admin. */
export function BranchDetail({ rid, data, links }: {
  rid: string;
  data: BranchPageData;
  links: { list: string; mainInfo: string; mainHours: string; qr: string; menuUrl: string; menuDisplay: string };
}) {
  const t = useT();
  const s = t.settings.branches;
  const { branch } = data;
  const section = "flex flex-col gap-3";
  const h2 = "text-lg font-extrabold";
  return (
    <div className="flex flex-col gap-8 pb-10">
      <section className={section} aria-labelledby="b-info">
        <h2 id="b-info" className={h2}>{s.sections.info}</h2>
        <InfoForm rid={rid} branch={branch} links={links} />
      </section>

      {!branch.is_main && (
        <section className={section} aria-labelledby="b-hours">
          <h2 id="b-hours" className={h2}>{s.sections.hours}</h2>
          <BranchHours rid={rid} branchId={branch.id} initial={data.hours} />
        </section>
      )}
      <section className={section} aria-labelledby="b-menu">
        <h2 id="b-menu" className={h2}>{s.sections.menu}</h2>
        <p className="text-sm text-ink-muted">{s.menuAtHint}</p>
        <BranchMenu rid={rid} branchId={branch.id} categories={data.categories} overrides={data.overrides} />
      </section>

      <section className={section} aria-labelledby="b-qr">
        <h2 id="b-qr" className={h2}>{s.sections.qr}</h2>
        <Card className="flex flex-col gap-1 p-4">
          <p className="text-sm text-ink-muted">{s.menuLink}</p>
          <a href={links.menuUrl} target="_blank" rel="noopener noreferrer" dir="ltr" className="truncate text-start font-semibold text-accent-text">{links.menuDisplay}</a>
        </Card>
        <Link href={links.qr} className="flex min-h-14 items-center justify-between rounded-card bg-surface px-4 font-semibold shadow-card">
          {t.settings.qr.title} <IconChevronRight size={18} className="text-ink-muted" />
        </Link>
      </section>
    </div>
  );
}

export function InfoForm({ rid, branch, links }: { rid: string; branch: BranchPageData["branch"]; links: { list: string; mainInfo: string; mainHours: string } }) {
  const t = useT();
  const s = t.settings.branches;
  const router = useRouter();
  const { run, pending } = useAction();
  const [f, setF] = useState({
    name: branch.name, address: branch.address ?? "", phone: branch.phone ? formatCIPhone(branch.phone) : "",
    whatsapp: branch.whatsapp ? formatCIPhone(branch.whatsapp) : "", maps_url: branch.maps_url ?? "",
  });
  async function submit(e: FormEvent) {
    e.preventDefault();
    await run(() => saveBranch(rid, branch.id, branch.is_main ? { name: f.name } : f), { success: s.saved });
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4 p-4">
        <Input label={s.name} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={s.namePlaceholder} maxLength={60} />
        {branch.is_main ? (
          <p className="text-sm text-ink-muted">
            {s.mainNote}{" "}
            <Link href={links.mainInfo} className="font-semibold text-accent-text underline">{t.settings.info.title}</Link>
            {" · "}
            <Link href={links.mainHours} className="font-semibold text-accent-text underline">{t.settings.hours.title}</Link>
          </p>
        ) : (
          <>
            <Input label={s.address} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} maxLength={200} />
            <Input label={s.phone} type="tel" dir="ltr" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="07 07 12 34 56" />
            <Input label={s.whatsapp} hint={s.whatsappHint} type="tel" dir="ltr" inputMode="tel" value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} placeholder="07 07 12 34 56" />
            <Input label={s.mapsUrl} hint={s.mapsHint} type="url" dir="ltr" value={f.maps_url} onChange={(e) => setF({ ...f, maps_url: e.target.value })} placeholder={s.mapsPlaceholder} />
          </>
        )}
      </Card>
      <Button type="submit" size="lg" block loading={pending} disabled={!f.name.trim()}>{t.save}</Button>
      {!branch.is_main && (
        <Button variant="ghost-danger" className="self-start" onClick={async () => {
          const r = await run(() => deleteBranch(rid, branch.id), { success: s.deleted });
          if (r.ok) router.push(links.list);
        }}>{t.delete}</Button>
      )}
    </form>
  );
}

export function BranchHours({ rid, branchId, initial }: { rid: string; branchId: string; initial: { weekday: number; opens_at: string; closes_at: string }[] }) {
  const t = useT();
  const s = t.settings.branches;
  const { run } = useAction();
  const [own, setOwn] = useState(initial.length > 0);
  return (
    <div className="flex flex-col gap-3">
      <Card className="px-4">
        <Toggle label={s.ownHours} description={own ? undefined : s.sameHours} checked={own}
          onChange={async (v) => {
            setOwn(v);
            // Back to the main location's hours: this location's own hours are removed.
            if (!v) await run(() => setOpeningHours(rid, [], branchId), { success: s.hoursSaved });
          }} />
      </Card>
      {own && <HoursForm rid={rid} branchId={branchId} initial={initial} savedLabel={s.hoursSaved} />}
    </div>
  );
}
