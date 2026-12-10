"use client";
import { useRouter } from "next/navigation";
import { useCallback, useState, useTransition } from "react";
import { useToast } from "@/components/ui";
import { useErrorText, useT } from "@/i18n/client";
import type { ActionResult } from "@/server/services/errors";

/** Run a server action with pending state, toast feedback and a data refresh. */
export function useAction() {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [running, setRunning] = useState(false);
  const t = useT();
  const errText = useErrorText();
  const run = useCallback(
    async <T,>(fn: () => Promise<ActionResult<T>>, opts: { success?: string; refresh?: boolean } = {}): Promise<ActionResult<T>> => {
      setRunning(true);
      let res: ActionResult<T>;
      try {
        res = await fn();
      } catch (e) {
        // After a new deploy, a page left open calls save endpoints that no longer exist: reload onto the new version.
        if (/server action/i.test(e instanceof Error ? e.message : String(e))) {
          setRunning(false);
          toast(t.newVersion, "danger");
          setTimeout(() => window.location.reload(), 1500);
          return { ok: false, error: t.newVersion };
        }
        res = { ok: false, error: navigator.onLine ? t.genericError : t.offlineRetry };
      }
      setRunning(false);
      // Server messages are French: show them in the owner's language (also for callers displaying res.error).
      if (!res.ok) { res = { ok: false, error: errText(res.error) }; toast(res.error, "danger"); }
      else {
        if (opts.success) toast(opts.success, "success");
        if (opts.refresh !== false) startTransition(() => router.refresh());
      }
      return res;
    },
    [router, toast, t, errText],
  );
  return { run, pending: pending || running };
}
