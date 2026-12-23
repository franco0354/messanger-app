import { memo } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type EmptyStateVariant =
  | "no-selection"
  | "no-chats"
  | "no-results"
  | "no-archived"
  | "no-messages";

export interface EmptyStateProps {
  variant: EmptyStateVariant;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

/**
 * Ultra-minimal geometric 1.5px-stroke SVG illustrations — calm, modern,
 * zero cartoonish shapes or loud gradients.
 */
function EmptyIllustration({ variant }: { variant: EmptyStateVariant }) {
  if (variant === "no-results") {
    return (
      <svg
        width="64"
        height="64"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="text-ink-tertiary"
      >
        <circle
          cx="29"
          cy="29"
          r="15"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M40 40L50 50"
          stroke="var(--accent-solid)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M24 29H34"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.55"
        />
      </svg>
    );
  }

  if (variant === "no-archived") {
    return (
      <svg
        width="64"
        height="64"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="text-ink-tertiary"
      >
        <rect
          x="12"
          y="16"
          width="40"
          height="10"
          rx="4"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M16 26V44C16 46.209 17.791 48 20 48H44C46.209 48 48 46.209 48 44V26"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M27 35H37"
          stroke="var(--accent-solid)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      width="72"
      height="64"
      viewBox="0 0 72 64"
      fill="none"
      aria-hidden="true"
      className="text-ink-tertiary"
    >
      {/* Back calm bubble */}
      <rect
        x="10"
        y="12"
        width="36"
        height="24"
        rx="12"
        stroke="currentColor"
        strokeWidth="1.5"
        opacity="0.55"
      />
      {/* Foreground accent bubble */}
      <rect
        x="26"
        y="24"
        width="36"
        height="24"
        rx="12"
        fill="var(--bg-canvas)"
        stroke="var(--accent-solid)"
        strokeWidth="1.5"
      />
      <circle cx="38" cy="36" r="1.5" fill="var(--accent-solid)" />
      <circle cx="44" cy="36" r="1.5" fill="var(--accent-solid)" opacity="0.65" />
      <circle cx="50" cy="36" r="1.5" fill="var(--accent-solid)" opacity="0.35" />
    </svg>
  );
}

function EmptyStateComponent({
  variant,
  title,
  description,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center px-6 py-12 max-w-[320px] mx-auto",
        className
      )}
    >
      <div className="mb-4">
        <EmptyIllustration variant={variant} />
      </div>
      <h3 className="text-[16px] leading-[22px] font-semibold text-ink-primary">
        {title}
      </h3>
      <p className="text-[14px] leading-[20px] text-ink-secondary mt-1.5">
        {description}
      </p>
      {actionLabel && onAction ? (
        <Button
          type="button"
          variant="primary"
          size="default"
          onClick={onAction}
          className="mt-6"
        >
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

export const EmptyState = memo(EmptyStateComponent);
