"use client";

import { useState } from "react";
import { Smile, SmilePlus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export const QUICK_EMOJIS = [
  "👍",
  "❤️",
  "😂",
  "😮",
  "😢",
  "🔥",
  "🎉",
  "🙏",
  "👏",
  "✨",
  "🤔",
  "💯",
] as const;

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
  align?: "start" | "end" | "center";
  variant?: "reaction" | "composer";
  disabled?: boolean;
}

export function EmojiPicker({
  onSelect,
  align = "center",
  variant = "reaction",
  disabled = false,
}: EmojiPickerProps) {
  const [open, setOpen] = useState(false);

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label={variant === "composer" ? "Insert emoji" : "Add reaction"}
          className={cn(
            "flex items-center justify-center rounded-full text-ink-secondary hover:text-ink-primary hover:bg-surface-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 disabled:opacity-45",
            variant === "composer" ? "h-10 w-10" : "h-8 w-8"
          )}
        >
          {variant === "composer" ? (
            <Smile className="w-5 h-5" strokeWidth={1.5} />
          ) : (
            <SmilePlus className="w-4 h-4" strokeWidth={1.5} />
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        side={variant === "composer" ? "top" : "bottom"}
        sideOffset={8}
        className="p-1.5 w-auto bg-surface border border-hairline shadow-float rounded-[16px]"
      >
        <div
          className="grid grid-cols-6 gap-0.5"
          role="listbox"
          aria-label="Emoji picker"
        >
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              role="option"
              aria-selected={false}
              aria-label={`Select ${emoji}`}
              onClick={() => {
                onSelect(emoji);
                setOpen(false);
              }}
              className="w-9 h-9 flex items-center justify-center rounded-full text-[18px] hover:bg-surface-subtle transition-transform duration-150 ease-out hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
            >
              {emoji}
            </button>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
