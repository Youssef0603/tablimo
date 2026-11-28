"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Bottom sheet on phones, centred modal on wider screens.
 * Built on <dialog> for native focus trapping, Esc to close and inert background.
 */
export function Sheet({
  open, onClose, title, children, footer, className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className={cn(
        "m-0 mt-auto w-full max-w-none max-h-[90dvh] rounded-t-sheet bg-surface p-0 text-ink shadow-raised backdrop:bg-ink/45 backdrop:animate-fade-in open:animate-sheet-in",
        "sm:m-auto sm:max-w-lg sm:rounded-sheet",
        className,
      )}
    >
      <div className="flex max-h-[90dvh] flex-col">
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-line-strong sm:hidden" aria-hidden />
        <header className="flex items-center justify-between gap-4 px-5 pt-3 pb-2">
          <h2 className="text-xl font-bold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="grid size-11 place-items-center rounded-full text-2xl text-ink-muted hover:bg-surface-muted"
          >
            <span aria-hidden>×</span>
          </button>
        </header>
        <div className="overflow-y-auto px-5 pb-5">{children}</div>
        {footer && <footer className="border-t border-line px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</footer>}
      </div>
    </dialog>
  );
}
