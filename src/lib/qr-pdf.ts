import QRCode from "qrcode";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type PDFImage } from "pdf-lib";
import { BRAND, MARK } from "@/components/brand/mark";
import { accentTheme, hexToRgb } from "./color";

const MM = 72 / 25.4;
export const FORMATS = {
  a6: { w: 105, h: 148, label: "A6 (chevalet de table)" },
  a5: { w: 148, h: 210, label: "A5 (affiche comptoir)" },
} as const;
export type StandFormat = keyof typeof FORMATS;

export interface StandInput {
  restaurantName: string;
  accentColor: string;
  menuUrl: string;
  displayUrl: string;
  tables: (string | null)[];
  format: StandFormat;
  /** PNG or JPEG bytes (convert WebP in the browser first). */
  logo?: Uint8Array | null;
  hasWhatsapp?: boolean;
}

const color = (hex: string) => { const [r, g, b] = hexToRgb(hex)!; return rgb(r / 255, g / 255, b / 255); };

/** Standard PDF fonts only cover Latin-1: keep accents, drop anything else. */
function safe(font: PDFFont, text: string): string {
  return Array.from(text).map((ch) => { try { font.encodeText(ch); return ch; } catch { return ch.normalize("NFD").replace(/[^\x20-\x7E]/g, ""); } }).join("");
}

function centered(page: PDFPage, font: PDFFont, text: string, size: number, y: number, c = rgb(0.11, 0.1, 0.09), maxWidth?: number) {
  let s = size;
  const t = safe(font, text);
  while (maxWidth && font.widthOfTextAtSize(t, s) > maxWidth && s > 6) s -= 0.5;
  const w = font.widthOfTextAtSize(t, s);
  page.drawText(t, { x: (page.getWidth() - w) / 2, y, size: s, font, color: c });
}

function drawQr(page: PDFPage, url: string, x: number, y: number, size: number) {
  const qr = QRCode.create(url, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  const cell = size / n;
  for (let r = 0; r < n; r++) {
    // Merge horizontal runs of dark modules: fewer shapes, no hairline gaps.
    let c = 0;
    while (c < n) {
      if (!qr.modules.get(r, c)) { c++; continue; }
      const start = c;
      while (c < n && qr.modules.get(r, c)) c++;
      page.drawRectangle({ x: x + start * cell, y: y + size - (r + 1) * cell, width: (c - start) * cell + 0.3, height: cell + 0.3, color: rgb(0, 0, 0) });
    }
  }
}

/** SVG path of a rounded rectangle (for pdf-lib drawSvgPath, which has no corner radius). */
const rounded = ({ x, y, width: w, height: h, rx: r }: { x: number; y: number; width: number; height: number; rx: number }) =>
  `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;

/** The Tablimo mark in vector (sharp in print). (x, y) = top-left corner, size in points. */
function drawMark(page: PDFPage, x: number, y: number, size: number) {
  const scale = size / 48;
  const brand = color(BRAND.color);
  page.drawSvgPath(rounded({ x: 0.75, y: 0.75, width: 46.5, height: 46.5, rx: 11.25 }), { x, y, scale, color: rgb(1, 1, 1), borderColor: color(BRAND.edge), borderWidth: 1.5 * scale });
  page.drawSvgPath(MARK.corners, { x, y, scale, borderColor: brand, borderWidth: 3 * scale, borderOpacity: 0.45, borderLineCap: 1 });
  page.drawSvgPath(rounded(MARK.top), { x, y, scale, color: brand });
  page.drawSvgPath(rounded(MARK.leg), { x, y, scale, color: brand });
}

/** "[mark] Tablimo · tablimo.com/restaurant" centred at the bottom of the stand. */
function drawFooter(page: PDFPage, bold: PDFFont, regular: PDFFont, displayUrl: string, k: number) {
  const size = 7.5 * k, mark = 4.6 * MM * k, gap = 1.4 * MM * k;
  const brandText = "Tablimo", sep = "  ·  ", url = safe(regular, displayUrl);
  const wBrand = bold.widthOfTextAtSize(brandText, size), wRest = regular.widthOfTextAtSize(sep + url, size);
  const total = mark + gap + wBrand + wRest;
  const x0 = (page.getWidth() - total) / 2, baseline = 4.5 * MM * k;
  drawMark(page, x0, baseline + mark - (mark - size * 0.72) / 2, mark);
  page.drawText(brandText, { x: x0 + mark + gap, y: baseline, size, font: bold, color: color(BRAND.ink) });
  page.drawText(sep + url, { x: x0 + mark + gap + wBrand, y: baseline, size, font: regular, color: rgb(0.47, 0.44, 0.42) });
}

/** One page per table (null = generic menu QR). Vector QR: prints sharp at any size. */
export async function buildStandsPdf(input: StandInput): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`QR codes — ${input.restaurantName}`);
  pdf.setCreator("Tablimo");
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  let logo: PDFImage | null = null;
  if (input.logo) {
    try { logo = await pdf.embedPng(input.logo); } catch { try { logo = await pdf.embedJpg(input.logo); } catch { logo = null; } }
  }
  const theme = accentTheme(input.accentColor);
  const { w, h } = FORMATS[input.format];
  const W = w * MM, H = h * MM;
  const k = w / 105; // scale relative to A6

  for (const table of input.tables) {
    const page = pdf.addPage([W, H]);
    const bandH = 34 * MM * k;
    page.drawRectangle({ x: 0, y: H - bandH, width: W, height: bandH, color: color(theme.accent) });
    const r = 9 * MM * k;
    const cy = H - bandH;
    page.drawCircle({ x: W / 2, y: cy, size: r + 1.5 * k, color: rgb(1, 1, 1) });
    if (logo) {
      page.drawImage(logo, { x: W / 2 - r, y: cy - r, width: 2 * r, height: 2 * r });
    } else {
      page.drawCircle({ x: W / 2, y: cy, size: r, color: color(theme.accent) });
      centered(page, bold, input.restaurantName.charAt(0).toUpperCase(), 18 * k, cy - 6.5 * k, color(theme.onAccent));
    }
    centered(page, bold, input.restaurantName, 15 * k, H - 15 * MM * k, color(theme.onAccent), W - 16 * MM * k);

    centered(page, bold, "Scannez pour voir le menu", 13 * k, H - 50 * MM * k);
    centered(page, regular, "Scan to see the menu", 9 * k, H - 55 * MM * k, rgb(0.37, 0.35, 0.32));

    const url = table ? `${input.menuUrl}${input.menuUrl.includes("?") ? "&" : "?"}t=${encodeURIComponent(table)}` : input.menuUrl;
    const qrSize = 62 * MM * k;
    const qrY = H - 60 * MM * k - qrSize;
    page.drawRectangle({ x: (W - qrSize) / 2 - 3 * MM * k, y: qrY - 3 * MM * k, width: qrSize + 6 * MM * k, height: qrSize + 6 * MM * k, color: rgb(1, 1, 1), borderColor: rgb(0.9, 0.89, 0.87), borderWidth: 0.6 });
    drawQr(page, url, (W - qrSize) / 2, qrY, qrSize);

    let y = qrY - 9 * MM * k;
    if (table) { centered(page, bold, `Table ${table}`, 16 * k, y, color(theme.accentText)); y -= 6 * MM * k; }
    if (input.hasWhatsapp) { centered(page, regular, "Commandez aussi sur WhatsApp", 8.5 * k, y, rgb(0.37, 0.35, 0.32)); }
    drawFooter(page, bold, regular, input.displayUrl, k);
  }
  return pdf.save();
}

/** Convert an image URL (e.g. WebP logo) to PNG bytes via canvas, for embedding in the PDF. Browser only. */
export async function imageUrlToPng(url: string): Promise<Uint8Array | null> {
  try {
    const blob = await (await fetch(url)).blob();
    const bmp = await createImageBitmap(blob);
    const canvas = document.createElement("canvas");
    const s = Math.min(bmp.width, bmp.height, 400);
    canvas.width = s; canvas.height = s;
    const ctx = canvas.getContext("2d")!;
    ctx.beginPath(); ctx.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2); ctx.clip();
    const side = Math.min(bmp.width, bmp.height);
    ctx.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, s, s);
    const png: Blob | null = await new Promise((res) => canvas.toBlob(res, "image/png"));
    return png ? new Uint8Array(await png.arrayBuffer()) : null;
  } catch {
    return null;
  }
}
