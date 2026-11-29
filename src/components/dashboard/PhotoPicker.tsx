"use client";
import { useRef, useState } from "react";
import { IconCamera } from "@/components/icons";
import { Spinner, useToast } from "@/components/ui";
import { processImage } from "@/lib/image-process";
import { imageUrl } from "@/lib/images";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { cn } from "@/lib/cn";

/**
 * Pick a photo (camera or gallery), compress/crop it on the phone, upload all sizes,
 * then hand back the storage path. Typical upload: < 200 KB.
 */
export function PhotoPicker({
  restaurantId, kind, value, onChange, aspect = 4 / 3, label, className, round,
}: {
  restaurantId: string;
  kind: "dish" | "logo" | "cover";
  value: string | null;
  onChange: (path: string | null) => Promise<void> | void;
  aspect?: number;
  label: string;
  className?: string;
  round?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const { toast } = useToast();

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast("Choisissez une photo (JPG, PNG, HEIC…).", "danger"); return; }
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
      toast("Impossible d'envoyer la photo. Vérifiez votre connexion et réessayez.", "danger");
      setPreview(null);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  const shown = preview ?? (value ? imageUrl(value, 400) : null);
  return (
    <div className={cn("flex items-center gap-4", className)}>
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={busy}
        aria-label={value ? `Changer : ${label}` : `Ajouter : ${label}`}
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
          {value ? "Changer la photo" : "Prendre / choisir une photo"}
        </button>
        {value && !busy && (
          <button type="button" onClick={() => { setPreview(null); void onChange(null); }} className="min-h-11 text-sm font-semibold text-danger">
            Retirer
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={(e) => onFile(e.target.files?.[0])} />
    </div>
  );
}
