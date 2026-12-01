"use client";
import { useRef, useState } from "react";
import { IconCamera, IconUpload } from "@/components/icons";
import { Spinner, useToast } from "@/components/ui";
import { processImage } from "@/lib/image-process";
import { imageUrl } from "@/lib/images";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";

/**
 * Pick a photo (camera or gallery), compress/crop it on the phone, upload all sizes,
 * then hand back the storage path. Typical upload: < 200 KB.
 */
export function PhotoPicker({
  restaurantId, kind, value, onChange, aspect = 4 / 3, label, className, round, variant = "compact",
}: {
  restaurantId: string;
  kind: "dish" | "logo" | "cover";
  value: string | null;
  onChange: (path: string | null) => Promise<void> | void;
  aspect?: number;
  label: string;
  className?: string;
  round?: boolean;
  /** "compact": thumbnail + text (phone). "panel": label on top, large drop zone (desktop admin). */
  variant?: "compact" | "panel";
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const { toast } = useToast();
  const t = useT();

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast(t.photo.notImage, "danger"); return; }
    setBusy(true);
    setPreview(URL.createObjectURL(file));
    try {
      const sizes = await processImage(file, { aspect });
      const dir = `${restaurantId}/${kind}/${crypto.randomUUID()}`;
      const sb = supabaseBrowser();
      for (const s of sizes) {
        const { error } = await sb.storage.from("menu-images").upload(`${dir}/${s.width}.${s.ext}`, s.blob, {
          contentType: s.blob.type, cacheControl: "31536000", upsert: false,
        });
        if (error) throw error;
      }
      await onChange(`${dir}/800.${sizes[0]!.ext}`);
    } catch {
      toast(t.photo.uploadFailed, "danger");
      setPreview(null);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  const shown = preview ?? (value ? imageUrl(value, aspect > 1 ? 800 : 400) : null);
  const [dragging, setDragging] = useState(false);
  const fileInput = <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={(e) => onFile(e.target.files?.[0])} />;

  if (variant === "panel") {
    return (
      <div className={cn("flex flex-col gap-2", className)}>
        <p className="text-sm font-semibold">{label}</p>
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); void onFile(e.dataTransfer.files?.[0]); }}
          disabled={busy}
          aria-label={value ? t.photo.change(label) : t.photo.add(label)}
          style={{ aspectRatio: String(aspect) }}
          className={cn(
            "group relative grid w-full place-items-center overflow-hidden rounded-xl border border-dashed text-center transition-colors",
            dragging ? "border-ink bg-surface-muted" : "border-line-strong bg-surface-muted/60 hover:border-ink-subtle hover:bg-surface-muted",
            shown && "border-solid border-line",
          )}
        >
          {shown ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shown} alt="" className="absolute inset-0 size-full object-cover" />
              <span className="absolute inset-0 grid place-items-center bg-black/45 text-sm font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">{t.photo.replace}</span>
            </>
          ) : (
            <span className="flex flex-col items-center gap-1.5 px-4">
              <span className="grid size-10 place-items-center rounded-full bg-surface text-ink-muted shadow-sm"><IconUpload size={18} /></span>
              <span className="text-sm font-semibold text-ink">{t.photo.upload}</span>
              {aspect > 1 && <span className="text-xs text-ink-muted">{t.photo.drop} · {t.photo.formats}</span>}
            </span>
          )}
          {busy && <span className="absolute inset-0 grid place-items-center bg-white/70"><Spinner className="size-6 text-ink" /></span>}
        </button>
        {value && !busy && (
          <div className="flex gap-3 text-sm font-medium">
            <button type="button" onClick={() => input.current?.click()} className="text-ink hover:underline">{t.photo.replace}</button>
            <button type="button" onClick={() => { setPreview(null); void onChange(null); }} className="text-danger hover:underline">{t.photo.remove}</button>
          </div>
        )}
        {fileInput}
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-4", className)}>
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={busy}
        aria-label={value ? t.photo.change(label) : t.photo.add(label)}
        className={cn(
          "relative grid shrink-0 place-items-center overflow-hidden border-2 border-dashed border-line-strong bg-surface-muted text-ink-muted",
          round ? "size-24 rounded-2xl" : "aspect-[4/3] w-36 rounded-md",
          shown && "border-solid border-transparent",
        )}
      >
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <IconCamera size={28} />
        )}
        {busy && <span className="absolute inset-0 grid place-items-center bg-white/70"><Spinner className="size-6 text-ink" /></span>}
      </button>
      <div className="flex flex-col items-start gap-1">
        <span className="text-sm font-semibold">{label}</span>
        <button type="button" onClick={() => input.current?.click()} disabled={busy} className="min-h-11 text-sm font-semibold text-accent-text">
          {value ? t.photo.changeBtn : t.photo.takeBtn}
        </button>
        {value && !busy && (
          <button type="button" onClick={() => { setPreview(null); void onChange(null); }} className="min-h-11 text-sm font-semibold text-danger">
            {t.photo.remove}
          </button>
        )}
      </div>
      {fileInput}
    </div>
  );
}
