"use client";

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type TouchEvent,
} from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

/**
 * Spring-animated BottomSheet on mobile that gracefully adapts into a calm
 * centered surface on desktop. Supports Escape key and swipe-down dismissal.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  description,
  children,
  className,
}: BottomSheetProps) {
  const [dragY, setDragY] = useState(0);
  const startYRef = useRef<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Focus container for screen-reader / keyboard users
    panelRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      setDragY(0);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    startYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    if (startYRef.current === null) return;
    const currentY = e.touches[0]?.clientY ?? startYRef.current;
    const delta = Math.max(0, currentY - startYRef.current);
    setDragY(delta);
  };

  const handleTouchEnd = () => {
    if (dragY > 88) {
      onClose();
    }
    setDragY(0);
    startYRef.current = null;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || "Options"}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-black/40 backdrop-blur-[3px] animate-fade-fast"
      />

      {/* Sheet Panel */}
      <div
        ref={panelRef}
        tabIndex={-1}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={
          dragY > 0
            ? { transform: `translateY(${dragY}px)`, transition: "none" }
            : undefined
        }
        className={cn(
          "relative z-10 w-full sm:max-w-[420px] bg-surface border-t sm:border border-hairline shadow-sheet",
          "rounded-t-[24px] sm:rounded-[20px] px-4 pt-3 pb-6 sm:p-5 outline-none",
          "animate-sheet-up max-h-[86vh] overflow-y-auto calm-scroll",
          className
        )}
      >
        {/* Mobile grab handle */}
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-9 rounded-full bg-hairline-strong sm:hidden"
        />

        {(title || description) ? (
          <div className="flex items-start justify-between gap-3 mb-4 px-1">
            <div className="min-w-0">
              {title ? (
                <h2 className="text-[16px] leading-[22px] font-semibold text-ink-primary truncate">
                  {title}
                </h2>
              ) : null}
              {description ? (
                <p className="text-[14px] leading-[20px] text-ink-secondary mt-0.5">
                  {description}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sheet"
              className="flex h-9 w-9 items-center justify-center rounded-full text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle transition-colors shrink-0"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        ) : null}

        {children}
      </div>
    </div>
  );
}
