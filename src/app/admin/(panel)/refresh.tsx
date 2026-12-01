"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { IconRefresh } from "@/components/icons";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { iconButton } from "./ui";

export function RefreshButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const t = useT().admin;
  return (
    <button type="button" onClick={() => start(() => router.refresh())} aria-label={t.refresh} title={t.refresh} className={iconButton}>
      <IconRefresh size={16} className={cn(pending && "animate-spin")} />
    </button>
  );
}
