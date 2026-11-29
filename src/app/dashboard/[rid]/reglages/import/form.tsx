"use client";
import { useRef, useState } from "react";
import { IconUpload } from "@/components/icons";
import { Button, Card, useToast } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { processImage } from "@/lib/image-process";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { registerMenuImport } from "@/server/actions/imports";

const STATUS: Record<string, string> = { uploaded: "Reçu — en attente", processing: "En cours de saisie", done: "Terminé ✓", failed: "Illisible — renvoyez une photo plus nette" };

export function ImportForm({ rid, imports }: { rid: string; imports: { id: string; file_path: string; status: string; created_at: string }[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  const { run } = useAction();

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      for (const file of Array.from(files).slice(0, 10)) {
        // Photos are shrunk (still readable: 1200px); PDFs are sent as-is (≤ 15 MB).
        let body: Blob = file;
        let ext = file.name.split(".").pop()?.toLowerCase() ?? "bin";
        if (file.type.startsWith("image/")) {
          const sizes = await processImage(file, { quality: 0.85 });
          const big = sizes[sizes.length - 1]!;
          body = big.blob; ext = big.ext;
        } else if (file.type !== "application/pdf") { toast("Envoyez une photo ou un PDF.", "danger"); continue; }
        const path = `${rid}/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabaseBrowser().storage.from("menu-imports").upload(path, body, { contentType: body.type || file.type });
        if (error) throw error;
        await run(() => registerMenuImport(rid, path), { refresh: false });
      }
      toast("Menu envoyé ! Nous vous prévenons dès qu'il est saisi.", "success");
      await run(async () => ({ ok: true as const, data: undefined }));
    } catch {
      toast("Envoi impossible. Vérifiez votre connexion et réessayez.", "danger");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <button type="button" onClick={() => input.current?.click()} disabled={busy}
        className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-line-strong bg-surface p-6 text-center">
        <IconUpload size={32} className="text-accent-text" />
        <span className="font-bold">{busy ? "Envoi en cours…" : "Choisir des photos ou un PDF"}</span>
        <span className="text-sm text-ink-muted">Une photo par page, bien à plat et lumineuse.</span>
      </button>
      <input ref={input} type="file" multiple accept="image/*,application/pdf" className="sr-only" tabIndex={-1} onChange={(e) => onFiles(e.target.files)} />
      {imports.length > 0 && (
        <Card className="divide-y divide-line">
          {imports.map((i) => (
            <div key={i.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <span>{new Date(i.created_at).toLocaleDateString("fr-CI", { day: "numeric", month: "long" })}</span>
              <span className="font-semibold">{STATUS[i.status] ?? i.status}</span>
            </div>
          ))}
        </Card>
      )}
      <Button variant="ghost" onClick={() => input.current?.click()} disabled={busy}>Ajouter d&apos;autres pages</Button>
    </div>
  );
}
