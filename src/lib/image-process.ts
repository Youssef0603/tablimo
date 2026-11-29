"use client";
import { IMAGE_WIDTHS, type ImageWidth } from "./images";

/**
 * Client-side image pipeline (runs on the owner's phone):
 * decode (respecting EXIF orientation) → optional centre crop → resize to 400/800/1200 → WebP (JPEG fallback).
 * Upload size per photo is typically 30–150 KB, so it works on slow mobile data, and the
 * server never has to process images (cheap, works on edge runtimes).
 */
export interface ProcessedImage { width: ImageWidth; blob: Blob; ext: "webp" | "jpg"; }

export async function processImage(file: Blob, opts: { aspect?: number; quality?: number } = {}): Promise<ProcessedImage[]> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    let sx = 0, sy = 0, sw = bitmap.width, sh = bitmap.height;
    if (opts.aspect) {
      const current = sw / sh;
      if (current > opts.aspect) { sw = Math.round(sh * opts.aspect); sx = Math.round((bitmap.width - sw) / 2); }
      else { sh = Math.round(sw / opts.aspect); sy = Math.round((bitmap.height - sh) / 2); }
    }
    const out: ProcessedImage[] = [];
    for (const width of IMAGE_WIDTHS) {
      const w = Math.min(width, sw);
      const h = Math.round((w / sw) * sh);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, w, h);
      // Thumbnails (400px) are what diners download most: encode them lighter.
      let blob = await toBlob(canvas, "image/webp", opts.quality ?? (width === 400 ? 0.62 : 0.72));
      let ext: "webp" | "jpg" = "webp";
      if (!blob || blob.type !== "image/webp") { blob = await toBlob(canvas, "image/jpeg", 0.8); ext = "jpg"; }
      if (!blob) throw new Error("encode failed");
      out.push({ width, blob, ext });
    }
    return out;
  } finally {
    bitmap.close();
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}
