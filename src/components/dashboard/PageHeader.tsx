import Link from "next/link";
import type { ReactNode } from "react";
import { IconChevronLeft } from "@/components/icons";
import { getT } from "@/i18n/server";

export async function PageHeader({ title, back, action, subtitle }: { title: string; back?: string; action?: ReactNode; subtitle?: ReactNode }) {
  const t = await getT();
  return (
    <div className="flex items-start gap-2 pb-4">
      {back && (
        <Link href={back} aria-label={t.back} className="-ms-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-surface-muted">
          <IconChevronLeft />
        </Link>
      )}
      <div className="min-w-0 flex-1 pt-1.5">
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-ink-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
