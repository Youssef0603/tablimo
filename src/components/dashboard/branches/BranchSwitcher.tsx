"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { IconChevronDown, IconPin } from "@/components/icons";
import { Spinner } from "@/components/ui";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";

/** Location picked once at the top of the panel: every page then works on that location. */
export function BranchSwitcher({ rid, branches, active, className }: {
  rid: string; branches: { slug: string; name: string; is_main: boolean }[]; active: string; className?: string;
}) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <label className={cn("relative flex h-10 min-w-0 items-center gap-2 rounded-full border border-line bg-surface ps-3 pe-9 text-sm font-semibold shadow-card", className)}>
      <span className="sr-only">{t.settings.branches.switchLabel}</span>
      {pending ? <Spinner className="size-4 shrink-0" /> : <IconPin size={16} className="shrink-0 text-accent-text" />}
      <select
        value={active}
        onChange={(e) => {
          document.cookie = `tablimo_branch_${rid}=${encodeURIComponent(e.target.value)}; path=/; max-age=31536000; samesite=lax`;
          start(() => router.refresh());
        }}
        className="absolute inset-0 cursor-pointer appearance-none rounded-full opacity-0"
      >
        {branches.map((b) => <option key={b.slug} value={b.slug}>{b.name}{b.is_main ? ` (${t.settings.branches.main})` : ""}</option>)}
      </select>
      <span className="truncate">{branches.find((b) => b.slug === active)?.name}</span>
      <IconChevronDown size={16} className="pointer-events-none absolute end-3 text-ink-muted" />
    </label>
  );
}
