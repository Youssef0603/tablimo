"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Bottom sheet on phones, centred modal on wider screens.
 * Built on <dialog> for native focus trapping, Esc to close and inert background.
 * Pass `hero` (e.g. a full-bleed photo) to get an immersive header with a floating close button.
 */
export function Sheet({
  open, onClose, title, children, footer, className, hero, closeLabel = "Fermer",
}: {
  /** Accessible label of the close button, in the page language. */
  closeLabel?: string;
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  hero?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      document.documentElement.style.overflow = "hidden";
    }
    if (!open && d.open) d.close();
    if (!open) document.documentElement.style.overflow = "";
    return () => { document.documentElement.style.overflow = ""; };
  }, [open]);

  const close = (
    <button
      type="button"
      onClick={onClose}
      aria-label={closeLabel}
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full text-xl",
        hero ? "bg-white/90 text-[#0e0e10] shadow-float backdrop-blur" : "bg-surface-muted text-ink",
      )}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M18 6 6 18M6 6l12 12" /></svg>
    </button>
  );

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className={cn(
        "m-0 mt-auto w-full max-w-none max-h-[92dvh] overflow-hidden rounded-t-sheet bg-surface-raised p-0 text-ink shadow-raised backdrop:bg-[var(--overlay)] backdrop:animate-fade-in open:animate-sheet-in",
        "sm:m-auto sm:max-w-lg sm:rounded-sheet",
        className,
      )}
    >
      <div className="flex max-h-[92dvh] flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {hero ? (
            <div className="relative">
              {hero}
              <div className="absolute top-3 end-3">{close}</div>
            </div>
          ) : (
            <header className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-surface-raised px-5 pt-5 pb-3">
              <h2 className="text-xl font-bold">{title}</h2>
              {close}
            </header>
          )}
          <div className={cn("px-5 pb-5", hero && "pt-5")}>{children}</div>
        </div>
        {footer && <footer className="border-t border-line bg-surface-raised px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</footer>}
      </div>
    </dialog>
  );
}
