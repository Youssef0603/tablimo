"use client";
import { useEffect, useState, type FormEvent } from "react";
import { IconX } from "@/components/icons";
import { Button, Card, Input, Tabs, useToast } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { imageUrl } from "@/lib/images";
import { createTableCodes, deleteTableCode } from "@/server/actions/tables";

type Format = "a6" | "a5";

function download(bytes: Uint8Array | Blob, name: string, type: string) {
  const blob = bytes instanceof Blob ? bytes : new Blob([bytes as BlobPart], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export function QrTools({ rid, restaurant, menuUrl, displayUrl, tables, tableQrEnabled, canManageTables }: {
  rid: string;
  restaurant: { name: string; slug: string; accent: string; logo: string | null; whatsapp: boolean; published: boolean };
  menuUrl: string; displayUrl: string;
  tables: { id: string; label: string; zone: string | null }[];
  tableQrEnabled: boolean; canManageTables: boolean;
}) {
  const { toast } = useToast();
  const { run, pending } = useAction();
  const [format, setFormat] = useState<Format>("a6");
  const [svg, setSvg] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [newTables, setNewTables] = useState("");

  useEffect(() => {
    void import("qrcode").then((QR) => QR.toString(menuUrl, { type: "svg", margin: 1, errorCorrectionLevel: "M" })).then(setSvg);
  }, [menuUrl]);

  async function makePdf(list: (string | null)[], name: string) {
    setBusy(true);
    try {
      const { buildStandsPdf, imageUrlToPng } = await import("@/lib/qr-pdf");
      const logo = restaurant.logo ? await imageUrlToPng(imageUrl(restaurant.logo, 400)) : null;
      const bytes = await buildStandsPdf({ restaurantName: restaurant.name, accentColor: restaurant.accent, menuUrl, displayUrl, tables: list, format, logo, hasWhatsapp: restaurant.whatsapp });
      download(bytes, `${name}-${format}.pdf`, "application/pdf");
      toast("PDF prêt à imprimer", "success");
    } catch {
      toast("Impossible de créer le PDF. Réessayez.", "danger");
    } finally {
      setBusy(false);
    }
  }

  async function downloadPng() {
    const QR = await import("qrcode");
    const dataUrl = await QR.toDataURL(menuUrl, { width: 1024, margin: 2, errorCorrectionLevel: "M" });
    download(await (await fetch(dataUrl)).blob(), `qr-${restaurant.slug}.png`, "image/png");
  }

  async function addTables(e: FormEvent) {
    e.preventDefault();
    // "1-12" creates tables 1 to 12; otherwise comma/space separated labels.
    const range = /^\s*(\d{1,3})\s*-\s*(\d{1,3})\s*$/.exec(newTables);
    const labels = range
      ? Array.from({ length: Math.max(0, Number(range[2]) - Number(range[1]) + 1) }, (_, i) => String(Number(range[1]) + i))
      : newTables.split(/[,\s]+/).filter(Boolean);
    const res = await run(() => createTableCodes(rid, labels), { success: "Tables ajoutées" });
    if (res.ok) setNewTables("");
  }

  return (
    <div className="flex flex-col gap-5 pb-8">
      {!restaurant.published && (
        <p className="rounded-md bg-warning-soft p-3 text-sm font-semibold text-warning">Votre menu n&apos;est pas encore publié : le QR code affichera « menu introuvable » tant qu&apos;il n&apos;est pas en ligne.</p>
      )}
      <Card className="flex flex-col items-center gap-3 p-5">
        <div role="img" aria-label={`QR code vers ${displayUrl}`} className="size-48 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="text-sm font-semibold">{displayUrl}</p>
      </Card>

      <Tabs label="Format d'impression" value={format} onChange={(v) => setFormat(v as Format)} items={[{ id: "a6", label: "A6 · chevalet" }, { id: "a5", label: "A5 · affiche" }]} />
      <Button size="lg" block loading={busy} onClick={() => makePdf([null], `qr-${restaurant.slug}`)}>Télécharger le PDF à imprimer</Button>
      <Button variant="secondary" block onClick={downloadPng}>Télécharger l&apos;image du QR code</Button>
      <p className="text-sm text-ink-muted">Astuce : imprimez sur papier épais (250 g) chez votre imprimeur et pliez en chevalet.</p>

      <section aria-labelledby="tables-title" className="flex flex-col gap-3 border-t border-line pt-5">
        <h2 id="tables-title" className="text-lg font-extrabold">QR codes par table</h2>
        <p className="text-sm text-ink-muted">Chaque table a son QR code : vous voyez quelles tables consultent le plus le menu, et la table apparaît dans les commandes WhatsApp.</p>
        {!tableQrEnabled ? (
          <p className="rounded-md bg-accent-soft p-3 text-sm font-semibold text-accent-text">Disponible avec la formule Pro.</p>
        ) : (
          <>
            {canManageTables && (
              <form onSubmit={addTables} className="flex items-end gap-2">
                <div className="flex-1"><Input label="Ajouter des tables" placeholder="1-12 ou T1, T2, TERRASSE" value={newTables} onChange={(e) => setNewTables(e.target.value)} /></div>
                <Button type="submit" loading={pending} disabled={!newTables.trim()}>Ajouter</Button>
              </form>
            )}
            {tables.length > 0 && (
              <>
                <ul className="flex flex-wrap gap-2">
                  {tables.map((t) => (
                    <li key={t.id} className="flex min-h-11 items-center gap-1 rounded-full border border-line-strong bg-surface pl-4 font-semibold">
                      {t.label}
                      {canManageTables ? (
                        <button type="button" aria-label={`Supprimer la table ${t.label}`} onClick={() => run(() => deleteTableCode(rid, t.id), { success: "Table supprimée" })} className="grid size-10 place-items-center rounded-full text-ink-muted"><IconX size={16} /></button>
                      ) : <span className="w-3" />}
                    </li>
                  ))}
                </ul>
                <Button block loading={busy} onClick={() => makePdf(tables.map((t) => t.label), `qr-tables-${restaurant.slug}`)}>
                  Télécharger les {tables.length} QR codes de table (PDF)
                </Button>
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
