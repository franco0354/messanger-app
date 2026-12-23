"use client";

import { memo } from "react";
import { Avatar } from "@/components/ui/avatar";

export interface TypingIndicatorProps {
  label: string;
  senderName?: string;
  senderAvatar?: string | null;
}

/**
 * Calm iMessage/Linear-style inline typing bubble with smoothly oscillating dots.
 */
function TypingIndicatorComponent({
  label,
  senderName = "Someone",
  senderAvatar = null,
}: TypingIndicatorProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="flex items-end gap-2 px-4 sm:px-6 mt-3 animate-msg-in"
    >
      <div className="w-7 shrink-0">
        <Avatar src={senderAvatar} name={senderName} size="xs" />
      </div>

      <div className="inline-flex items-center gap-1.5 rounded-[20px] rounded-bl-[6px] bg-bubble-in px-4 py-3">
        <span className="w-1.5 h-1.5 rounded-full bg-ink-secondary animate-typing-dot [animation-delay:0ms]" />
        <span className="w-1.5 h-1.5 rounded-full bg-ink-secondary animate-typing-dot [animation-delay:160ms]" />
        <span className="w-1.5 h-1.5 rounded-full bg-ink-secondary animate-typing-dot [animation-delay:320ms]" />
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

export const TypingIndicator = memo(TypingIndicatorComponent);
