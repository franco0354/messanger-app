"use client";

import { memo, useState } from "react";
import { Users } from "lucide-react";
import { cn } from "@/lib/utils";

export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

export interface AvatarProps {
  src?: string | null;
  name: string;
  size?: AvatarSize;
  isOnline?: boolean;
  showPresence?: boolean;
  isGroup?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<AvatarSize, { box: string; text: string; dot: string; icon: string }> = {
  xs: {
    box: "w-7 h-7",
    text: "text-[11px]",
    dot: "w-2 h-2 border-[1.5px]",
    icon: "w-3.5 h-3.5",
  },
  sm: {
    box: "w-9 h-9",
    text: "text-[12px]",
    dot: "w-2.5 h-2.5 border-2",
    icon: "w-4 h-4",
  },
  md: {
    box: "w-11 h-11",
    text: "text-[14px]",
    dot: "w-3 h-3 border-2",
    icon: "w-5 h-5",
  },
  lg: {
    box: "w-14 h-14",
    text: "text-[16px]",
    dot: "w-3.5 h-3.5 border-2",
    icon: "w-6 h-6",
  },
  xl: {
    box: "w-20 h-20",
    text: "text-[20px]",
    dot: "w-4 h-4 border-2",
    icon: "w-8 h-8",
  },
};

// Restrained, calm neutral-tinted surfaces for initials (no loud gradients)
const TONE_CLASSES = [
  "bg-brand-soft text-brand-text",
  "bg-surface-subtle text-ink-primary",
  "bg-zinc-200/80 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200",
  "bg-slate-200/75 text-slate-800 dark:bg-slate-800/90 dark:text-slate-200",
] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getToneIndex(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % TONE_CLASSES.length;
}

function AvatarComponent({
  src,
  name,
  size = "md",
  isOnline = false,
  showPresence = false,
  isGroup = false,
  className,
}: AvatarProps) {
  const [imgError, setImgError] = useState(false);
  const spec = SIZE_CLASSES[size];
  const showImage = Boolean(src) && !imgError;
  const tone = TONE_CLASSES[getToneIndex(name)];

  return (
    <div className={cn("relative inline-flex shrink-0 select-none", className)}>
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src!}
          alt={name}
          loading="lazy"
          onError={() => setImgError(true)}
          className={cn(
            spec.box,
            "rounded-full object-cover ring-1 ring-hairline bg-surface-subtle"
          )}
        />
      ) : (
        <div
          role="img"
          aria-label={name}
          className={cn(
            spec.box,
            spec.text,
            tone,
            "rounded-full font-semibold flex items-center justify-center ring-1 ring-hairline"
          )}
        >
          {isGroup ? (
            <Users className={spec.icon} strokeWidth={1.5} aria-hidden="true" />
          ) : (
            getInitials(name)
          )}
        </div>
      )}

      {showPresence && !isGroup && isOnline ? (
        <span
          aria-label="Online"
          className={cn(
            "absolute bottom-0 right-0 rounded-full bg-online border-surface",
            spec.dot
          )}
        />
      ) : null}
    </div>
  );
}

export const Avatar = memo(AvatarComponent);
