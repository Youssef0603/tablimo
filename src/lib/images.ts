/**
 * Images are resized on upload into fixed widths and stored as
 *   {restaurant_id}/{kind}/{id}/{width}.webp
 * `image_path` stores the 800px key; other widths are derived. Served straight from the CDN.
 */
export const IMAGE_WIDTHS = [400, 800, 1200] as const;
export type ImageWidth = (typeof IMAGE_WIDTHS)[number];

export function imageBaseUrl(): string {
  const custom = process.env.NEXT_PUBLIC_IMAGE_BASE_URL;
  if (custom) return custom.replace(/\/$/, "");
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/menu-images`;
}

export function imageKey(path: string, width: ImageWidth): string {
  return path.replace(/\/\d+\.(webp|jpg)$/, `/${width}.$1`);
}

export function imageUrl(path: string, width: ImageWidth = 800): string {
  return `${imageBaseUrl()}/${imageKey(path, width)}`;
}

export function imageSrcSet(path: string, widths: readonly ImageWidth[] = IMAGE_WIDTHS): string {
  return widths.map((w) => `${imageUrl(path, w)} ${w}w`).join(", ");
}
