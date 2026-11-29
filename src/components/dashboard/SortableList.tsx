"use client";
import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { IconGrip } from "@/components/icons";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";

/**
 * Touch-friendly drag to reorder (drag the grip), plus keyboard support
 * (focus the grip, ArrowUp / ArrowDown). Calls onReorder with the new id order on drop.
 */
export function SortableList<T extends { id: string }>({
  items, onReorder, render, label, className,
}: {
  items: T[];
  onReorder: (ids: string[]) => void;
  render: (item: T, handle: ReactNode) => ReactNode;
  label: (item: T) => string;
  className?: string;
}) {
  const t = useT();
  const [order, setOrder] = useState<string[] | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const rects = useRef<{ id: string; mid: number }[]>([]);
  const listRef = useRef<HTMLUListElement>(null);
  const ids = order ?? items.map((i) => i.id);
  const byId = new Map(items.map((i) => [i.id, i]));

  function start(e: PointerEvent, id: string) {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    rects.current = Array.from(listRef.current!.children).map((el) => {
      const r = el.getBoundingClientRect();
      return { id: (el as HTMLElement).dataset.id!, mid: r.top + r.height / 2 };
    });
    setOrder(items.map((i) => i.id));
    setDragging(id);
  }
  function move(e: PointerEvent) {
    if (!dragging || !order) return;
    const slots = rects.current;
    let target = slots.findIndex((s) => e.clientY < s.mid);
    if (target === -1) target = slots.length - 1;
    const from = order.indexOf(dragging);
    if (from === target) return;
    const next = order.filter((x) => x !== dragging);
    next.splice(target, 0, dragging);
    setOrder(next);
    if (navigator.vibrate) navigator.vibrate(5);
  }
  function end() {
    if (dragging && order && order.join() !== items.map((i) => i.id).join()) onReorder(order);
    setDragging(null);
    setOrder(null);
  }
  function key(e: KeyboardEvent, id: string) {
    const cur = items.map((i) => i.id);
    const i = cur.indexOf(id);
    const j = e.key === "ArrowUp" ? i - 1 : e.key === "ArrowDown" ? i + 1 : -1;
    if (j < 0 || j >= cur.length || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    e.preventDefault();
    [cur[i], cur[j]] = [cur[j]!, cur[i]!];
    onReorder(cur);
    requestAnimationFrame(() => listRef.current?.querySelector<HTMLElement>(`[data-id="${id}"] [data-grip]`)?.focus());
  }

  return (
    <ul ref={listRef} className={className}>
      {ids.map((id) => {
        const item = byId.get(id);
        if (!item) return null;
        const handle = (
          <button
            type="button"
            data-grip
            aria-label={t.move(label(item))}
            onPointerDown={(e) => start(e, id)}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            onKeyDown={(e) => key(e, id)}
            className="grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-md text-ink-subtle active:cursor-grabbing"
          >
            <IconGrip />
          </button>
        );
        return (
          <li key={id} data-id={id} className={cn("transition-shadow", dragging === id && "relative z-10 bg-surface shadow-raised")}>
            {render(item, handle)}
          </li>
        );
      })}
    </ul>
  );
}
