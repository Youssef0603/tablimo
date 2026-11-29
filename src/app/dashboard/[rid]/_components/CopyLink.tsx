"use client";
import { IconCopy, IconShare } from "@/components/icons";
import { useToast } from "@/components/ui";
import { useT } from "@/i18n/client";

export function CopyLink({ url, display }: { url: string; display: string }) {
  const { toast } = useToast();
  const t = useT();
  return (
    <div className="flex items-center gap-2 rounded-md bg-surface-muted p-1 ps-3">
      <span dir="ltr" className="min-w-0 flex-1 truncate text-start text-sm font-semibold">{display}</span>
      <button
        type="button"
        aria-label={t.copyLink}
        onClick={async () => { try { await navigator.clipboard.writeText(url); toast(t.copied, "success"); } catch { toast(t.copyFailed, "danger"); } }}
        className="grid size-11 place-items-center rounded-md hover:bg-surface"
      >
        <IconCopy size={18} />
      </button>
      <button
        type="button"
        aria-label={t.shareLink}
        onClick={async () => { try { if (navigator.share) await navigator.share({ url, title: t.ourMenu }); else { await navigator.clipboard.writeText(url); toast(t.copied, "success"); } } catch {} }}
        className="grid size-11 place-items-center rounded-md hover:bg-surface"
      >
        <IconShare size={18} />
      </button>
    </div>
  );
}
