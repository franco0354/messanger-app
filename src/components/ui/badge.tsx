import { memo, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant = "accent" | "muted" | "subtle";

export interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
  "aria-label"?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  accent: "bg-brand text-brand-foreground",
  muted: "bg-surface-subtle text-ink-secondary",
  subtle: "bg-surface-subtle text-ink-secondary border border-hairline",
};

function BadgeComponent({
  children,
  variant = "accent",
  className,
  "aria-label": ariaLabel,
}: BadgeProps) {
  return (
    <span
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center justify-center rounded-full text-[12px] leading-none font-semibold tabular-nums shrink-0",
        "min-w-[20px] h-[20px] px-1.5",
        VARIANT_CLASSES[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export const Badge = memo(BadgeComponent);
