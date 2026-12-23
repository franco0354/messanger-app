"use client";

import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export interface HeaderProps {
  title: string;
  subtitle?: ReactNode;
  subtitleAccent?: boolean;
  avatarSrc?: string | null;
  isOnline?: boolean;
  isGroup?: boolean;
  showBack?: boolean;
  onBack?: () => void;
  onTitleClick?: () => void;
  actions?: ReactNode;
  isLoading?: boolean;
  className?: string;
}

/**
 * Glassmorphic sticky header for the Chat Screen (and detail views).
 * Strictly limits hierarchy to 2 text levels + minimal circular action icons.
 */
export function Header({
  title,
  subtitle,
  subtitleAccent = false,
  avatarSrc,
  isOnline = false,
  isGroup = false,
  showBack = false,
  onBack,
  onTitleClick,
  actions,
  isLoading = false,
  className,
}: HeaderProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-20 flex items-center justify-between gap-2 px-2 sm:px-4 h-16 shrink-0",
        "glass-surface border-b border-hairline",
        className
      )}
    >
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
        {showBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to conversations"
            className="md:hidden flex h-11 w-11 items-center justify-center rounded-full text-ink-primary hover:bg-surface-subtle active:scale-95 transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.5} />
          </button>
        ) : null}

        {isLoading ? (
          <div className="flex items-center gap-3 pl-1" aria-label="Loading conversation">
            <div className="w-9 h-9 rounded-full skeleton-shimmer shrink-0" />
            <div className="space-y-1.5">
              <div className="h-3.5 w-28 rounded-full skeleton-shimmer" />
              <div className="h-2.5 w-16 rounded-full skeleton-shimmer" />
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={onTitleClick}
            disabled={!onTitleClick}
            className={cn(
              "flex items-center gap-3 min-w-0 text-left rounded-[12px] py-1 pr-2 transition-colors",
              onTitleClick
                ? "hover:bg-surface-subtle/80 cursor-pointer pl-1"
                : "cursor-default"
            )}
          >
            <Avatar
              src={avatarSrc}
              name={title}
              size="sm"
              isOnline={isOnline}
              showPresence={!isGroup}
              isGroup={isGroup}
            />
            <div className="min-w-0">
              <h2 className="text-[16px] leading-[20px] font-semibold text-ink-primary truncate">
                {title}
              </h2>
              {subtitle ? (
                <p
                  className={cn(
                    "text-[12px] leading-[16px] truncate mt-0.5",
                    subtitleAccent
                      ? "text-brand-text font-semibold"
                      : "text-ink-secondary"
                  )}
                >
                  {subtitle}
                </p>
              ) : null}
            </div>
          </button>
        )}
      </div>

      {actions ? (
        <div className="flex items-center gap-1 shrink-0">{actions}</div>
      ) : null}
    </header>
  );
}
