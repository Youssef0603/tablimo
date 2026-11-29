"use client";
import { IconCopy, IconShare } from "@/components/icons";
import { useToast } from "@/components/ui";

export function CopyLink({ url, display }: { url: string; display: string }) {
  const { toast } = useToast();
  return (
    <div className="flex items-center gap-2 rounded-md bg-surface-muted p-1 pl-3">
      <span className="min-w-0 flex-1 truncate text-sm font-semibold">{display}</span>
      <button
        type="button"
        aria-label="Copier le lien"
        onClick={async () => { try { await navigator.clipboard.writeText(url); toast("Lien copié", "success"); } catch { toast("Copie impossible", "danger"); } }}
        className="grid size-11 place-items-center rounded-md hover:bg-surface"
      >
        <IconCopy size={18} />
      </button>
      <button
        type="button"
        aria-label="Partager le lien"
        onClick={async () => { try { if (navigator.share) await navigator.share({ url, title: "Notre menu" }); else { await navigator.clipboard.writeText(url); toast("Lien copié", "success"); } } catch {} }}
        className="grid size-11 place-items-center rounded-md hover:bg-surface"
      >
        <IconShare size={18} />
      </button>
    </div>
  );
}
