"use client";
import { useRouter } from "next/navigation";
import { useCallback, useState, useTransition } from "react";
import { useToast } from "@/components/ui";
import type { ActionResult } from "@/server/services/errors";

/** Run a server action with pending state, toast feedback and a data refresh. */
export function useAction() {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [running, setRunning] = useState(false);
  const run = useCallback(
    async <T,>(fn: () => Promise<ActionResult<T>>, opts: { success?: string; refresh?: boolean } = {}): Promise<ActionResult<T>> => {
      setRunning(true);
      let res: ActionResult<T>;
      try {
        res = await fn();
      } catch {
        res = { ok: false, error: navigator.onLine ? "Une erreur est survenue. Réessayez." : "Vous êtes hors ligne. Reconnectez-vous puis réessayez." };
      }
      setRunning(false);
      if (!res.ok) toast(res.error, "danger");
      else {
        if (opts.success) toast(opts.success, "success");
        if (opts.refresh !== false) startTransition(() => router.refresh());
      }
      return res;
    },
    [router, toast],
  );
  return { run, pending: pending || running };
}
