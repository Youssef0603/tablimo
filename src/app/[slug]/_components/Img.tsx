"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { IMAGE_WIDTHS, imageSrcSet, imageUrl, type ImageWidth } from "@/lib/images";
import { cn } from "@/lib/cn";

/** One shared observer: photos load only when they come within ~300px of the screen (incl. horizontal carousels). */
let observer: IntersectionObserver | null = null;
const callbacks = new WeakMap<Element, () => void>();
function observe(el: Element, cb: () => void) {
  if (typeof IntersectionObserver === "undefined") { cb(); return () => {}; }
  observer ??= new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) { callbacks.get(e.target)?.(); observer!.unobserve(e.target); callbacks.delete(e.target); }
    }
  }, { rootMargin: "300px" });
  callbacks.set(el, cb);
  observer.observe(el);
  return () => { observer?.unobserve(el); callbacks.delete(el); };
}

/**
 * CDN image from the pre-sized WebP variants.
 * - `max` caps the variant the browser may pick (a 112px thumbnail never downloads the 1200px file on a 3x screen).
 * - Diners pay for mobile data: images load only when close to the viewport (tighter than native lazy-loading).
 */
export function Img({
  path, alt = "", sizes, className, max = 1200, eager, ...rest
}: { path: string; alt?: string; sizes: string; className?: string; max?: ImageWidth; eager?: boolean } & Omit<React.ComponentProps<"img">, "src" | "srcSet">) {
  const ref = useRef<HTMLImageElement>(null);
  const [show, setShow] = useState(Boolean(eager));
  useEffect(() => {
    if (show || !ref.current) return;
    return observe(ref.current, () => setShow(true));
  }, [show]);
  const widths = IMAGE_WIDTHS.filter((w) => w <= max);
  return (
    <img
      ref={ref}
      src={show ? imageUrl(path, max) : undefined}
      srcSet={show && widths.length > 1 ? imageSrcSet(path, widths) : undefined}
      sizes={widths.length > 1 ? sizes : undefined}
      alt={alt}
      decoding="async"
      fetchPriority={eager ? "high" : undefined}
      className={cn("bg-surface-muted object-cover", className)}
      {...rest}
    />
  );
}
