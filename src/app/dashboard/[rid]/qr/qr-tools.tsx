"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { IconX } from "@/components/icons";
import { Button, Card, Input, Tabs, useToast } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { useT } from "@/i18n/client";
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

export function QrTools({ rid, restaurant, menuUrl, displayUrl, tables, tableQrEnabled, canManageTables, desktop, branches = [], branch = null, branchHref }: {
  rid: string;
  /** Several locations: each has its own QR codes (?b=slug) and tables. */
  branches?: { id: string; slug: string; name: string; is_main: boolean }[];
  branch?: { id: string; slug: string; name: string; is_main: boolean } | null;
  /** Page address to switch location (?etablissement=slug is added). */
  branchHref?: string;
  restaurant: { name: string; slug: string; accent: string; logo: string | null; whatsapp: boolean; published: boolean };
  menuUrl: string; displayUrl: string;
  tables: { id: string; label: string; zone: string | null }[];
  tableQrEnabled: boolean; canManageTables: boolean;
  /** Admin panel layout (same actions). */
  desktop?: boolean;
}) {
  const t = useT();
  const s = t.settings.qr;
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
      const bytes = await buildStandsPdf({ restaurantName: branch && !branch.is_main ? `${restaurant.name} – ${branch.name}` : restaurant.name, accentColor: restaurant.accent, menuUrl, displayUrl, tables: list, format, logo, hasWhatsapp: restaurant.whatsapp });
      download(bytes, `${name}-${format}.pdf`, "application/pdf");
      toast(s.pdfReady, "success");
    } catch {
      toast(s.pdfFailed, "danger");
    } finally {
      setBusy(false);
    }
  }

  async function downloadPng() {
    const QR = await import("qrcode");
    const dataUrl = await QR.toDataURL(menuUrl, { width: 1024, margin: 2, errorCorrectionLevel: "M" });
    download(await (await fetch(dataUrl)).blob(), `qr-${restaurant.slug}${branch && !branch.is_main ? `-${branch.slug}` : ""}.png`, "image/png");
  }

  async function addTables(e: FormEvent) {
    e.preventDefault();
    // "1-12" creates tables 1 to 12; otherwise comma/space separated labels.
    const range = /^\s*(\d{1,3})\s*-\s*(\d{1,3})\s*$/.exec(newTables);
    const labels = range
      ? Array.from({ length: Math.max(0, Number(range[2]) - Number(range[1]) + 1) }, (_, i) => String(Number(range[1]) + i))
      : newTables.split(/[,\s]+/).filter(Boolean);
    const res = await run(() => createTableCodes(rid, labels, undefined, branch && !branch.is_main ? branch.id : null), { success: s.added });
    if (res.ok) setNewTables("");
  }

  const picker = branches.length > 1 && branchHref ? (
    <nav aria-label={s.branch} className="flex flex-col gap-2">
      <p className="text-sm font-semibold">{s.branch}</p>
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {branches.map((b) => {
          const on = b.slug === branch?.slug;
          return (
            <Link key={b.slug} href={`${branchHref}?etablissement=${encodeURIComponent(b.slug)}`} aria-current={on ? "page" : undefined} replace scroll={false}
              className={on ? "inline-flex min-h-10 shrink-0 items-center rounded-full bg-ink px-4 text-sm font-semibold text-canvas" : "inline-flex min-h-10 shrink-0 items-center rounded-full bg-surface-muted px-4 text-sm font-semibold text-ink-muted hover:text-ink"}>
              {b.name}
            </Link>
          );
        })}
      </div>
      <p className="text-sm text-ink-muted">{s.branchHint}</p>
    </nav>
  ) : null;

  if (desktop) {
    const card = "overflow-hidden rounded-xl border border-line bg-surface";
    const section = "grid gap-6 px-5 py-6 md:grid-cols-[240px_minmax(0,1fr)] md:gap-10 md:px-6";
    const fmt = (id: Format, label: string) => (
      <button type="button" role="radio" aria-checked={format === id} onClick={() => setFormat(id)}
        className={format === id ? "h-8 rounded-md bg-surface px-3.5 text-sm font-medium shadow-sm" : "h-8 rounded-md px-3.5 text-sm font-medium text-ink-muted hover:text-ink"}>{label}</button>
    );
    return (
      <div className="flex max-w-5xl flex-col gap-6">
        {picker}
        {!restaurant.published && <p className="rounded-lg border border-warning/20 bg-warning-soft px-4 py-3 text-sm font-medium text-warning">{s.notPublished}</p>}
        <div className={card}>
          <section className={section}>
            <div>
              <div role="img" aria-label={s.imgLabel(displayUrl)} className="aspect-square w-full max-w-[220px] rounded-lg border border-line bg-white p-3 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />
              <p className="mt-2 text-sm font-medium" dir="ltr">{displayUrl}</p>
            </div>
            <div className="flex flex-col gap-5">
              <div>
                <p className="mb-2 text-sm font-semibold">{s.format}</p>
                <div role="radiogroup" aria-label={s.format} className="inline-flex rounded-lg border border-line bg-surface-muted p-0.5">{fmt("a6", s.a6)}{fmt("a5", s.a5)}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" loading={busy} onClick={() => makePdf([null], `qr-${restaurant.slug}${branch && !branch.is_main ? `-${branch.slug}` : ""}`)}>{s.downloadPdf}</Button>
                <Button size="sm" variant="secondary" onClick={downloadPng}>{s.downloadPng}</Button>
              </div>
              <p className="text-sm text-ink-muted">{s.tip}</p>
            </div>
          </section>
        </div>
        <div className={card}>
          <section className={section} aria-labelledby="tables-title">
            <div><h2 id="tables-title" className="text-sm font-semibold">{s.tablesTitle}</h2><p className="mt-1 text-sm text-ink-muted">{s.tablesHint}</p></div>
            {!tableQrEnabled ? <p className="text-sm text-ink-muted">{s.proOnly}</p> : (
              <div className="flex flex-col gap-4">
                {canManageTables && (
                  <form onSubmit={addTables} className="flex max-w-lg items-end gap-2">
                    <div className="flex-1"><Input label={s.addTables} placeholder={s.addTablesPlaceholder} value={newTables} onChange={(e) => setNewTables(e.target.value)} /></div>
                    <Button type="submit" size="sm" loading={pending} disabled={!newTables.trim()}>{t.add}</Button>
                  </form>
                )}
                {tables.length === 0 ? <p className="text-sm text-ink-muted">{s.noTables}</p> : (
                  <>
                    <ul className="flex flex-wrap gap-2">
                      {tables.map((tb) => (
                        <li key={tb.id} className="inline-flex h-8 items-center gap-1 rounded-lg border border-line ps-3 text-sm font-medium">
                          {tb.label}
                          {canManageTables && <button type="button" aria-label={s.deleteTable(tb.label)} onClick={() => run(() => deleteTableCode(rid, tb.id), { success: s.deleted })} className="grid size-7 place-items-center rounded-md text-ink-muted hover:text-danger"><IconX size={14} /></button>}
                        </li>
                      ))}
                    </ul>
                    <div><Button size="sm" variant="secondary" loading={busy} onClick={() => makePdf(tables.map((tb) => tb.label), `qr-tables-${restaurant.slug}${branch && !branch.is_main ? `-${branch.slug}` : ""}`)}>{s.downloadTables(tables.length)}</Button></div>
                  </>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 pb-8">
      {picker}
      {!restaurant.published && (
        <p className="rounded-md bg-warning-soft p-3 text-sm font-semibold text-warning">{s.notPublished}</p>
      )}
      <Card className="flex flex-col items-center gap-3 p-5">
        <div role="img" aria-label={s.imgLabel(displayUrl)} className="size-48 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="text-sm font-semibold" dir="ltr">{displayUrl}</p>
      </Card>

      <Tabs label={s.format} value={format} onChange={(v) => setFormat(v as Format)} items={[{ id: "a6", label: s.a6 }, { id: "a5", label: s.a5 }]} />
      <Button size="lg" block loading={busy} onClick={() => makePdf([null], `qr-${restaurant.slug}${branch && !branch.is_main ? `-${branch.slug}` : ""}`)}>{s.downloadPdf}</Button>
      <Button variant="secondary" block onClick={downloadPng}>{s.downloadPng}</Button>
      <p className="text-sm text-ink-muted">{s.tip}</p>

      <section aria-labelledby="tables-title" className="flex flex-col gap-3 border-t border-line pt-5">
        <h2 id="tables-title" className="text-lg font-extrabold">{s.tablesTitle}</h2>
        <p className="text-sm text-ink-muted">{s.tablesHint}</p>
        {!tableQrEnabled ? (
          <p className="rounded-md bg-accent-soft p-3 text-sm font-semibold text-accent-text">{s.proOnly}</p>
        ) : (
          <>
            {canManageTables && (
              <form onSubmit={addTables} className="flex items-end gap-2">
                <div className="flex-1"><Input label={s.addTables} placeholder={s.addTablesPlaceholder} value={newTables} onChange={(e) => setNewTables(e.target.value)} /></div>
                <Button type="submit" loading={pending} disabled={!newTables.trim()}>{t.add}</Button>
              </form>
            )}
            {tables.length > 0 && (
              <>
                <ul className="flex flex-wrap gap-2">
                  {tables.map((tb) => (
                    <li key={tb.id} className="flex min-h-11 items-center gap-1 rounded-full bg-surface ps-4 font-semibold shadow-card">
                      {tb.label}
                      {canManageTables ? (
                        <button type="button" aria-label={s.deleteTable(tb.label)} onClick={() => run(() => deleteTableCode(rid, tb.id), { success: s.deleted })} className="grid size-10 place-items-center rounded-full text-ink-muted"><IconX size={16} /></button>
                      ) : <span className="w-3" />}
                    </li>
                  ))}
                </ul>
                <Button block loading={busy} onClick={() => makePdf(tables.map((tb) => tb.label), `qr-tables-${restaurant.slug}${branch && !branch.is_main ? `-${branch.slug}` : ""}`)}>
                  {s.downloadTables(tables.length)}
                </Button>
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
