"use client";
import Link from "next/link";
import { IconPlus } from "@/components/icons";
import { useT } from "@/i18n/client";
import type { BranchPageData } from "@/server/services/branches";
import { BranchMenu } from "./BranchMenu";

/**
 * Menu, prices and sold-out of the location picked at the top of the panel.
 * The dishes themselves (name, photo, categories) are shared and edited on the "all locations" page.
 */
export function BranchMenuScreen({ rid, data, links }: {
  rid: string; data: BranchPageData;
  links: { newDish: string; editAll: string; dishPrefix: string };
}) {
  const t = useT();
  const s = t.settings.branches;
  return (
    <div className="flex flex-col gap-4 pb-10">
      <div className="rounded-card border border-accent/25 bg-accent-soft p-4">
        <p className="font-bold">{s.menuAt(data.branch.name)}</p>
        <p className="mt-1 text-sm text-ink-muted">{s.menuAtHint}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={links.newDish} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-canvas"><IconPlus size={16} /> {t.menuEditor.editor.addDish}</Link>
        <Link href={links.editAll} title={s.editAllHint} className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-4 text-sm font-semibold">{s.editAll}</Link>
      </div>
      <p className="text-xs text-ink-muted">{s.editAllHint}</p>
      <BranchMenu rid={rid} branchId={data.branch.id} categories={data.categories} overrides={data.overrides} dishHrefPrefix={links.dishPrefix} />
    </div>
  );
}
