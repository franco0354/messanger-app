"use client";

import { memo, useRef, useState, type TouchEvent } from "react";
import Link from "next/link";
import {
  Archive,
  ArchiveRestore,
  Bell,
  BellOff,
  MoreHorizontal,
  Pin,
  PinOff,
  Trash2,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { ConversationSummary } from "@/lib/messenger/types";
import {
  formatSidebarTimestamp,
  getConversationDisplay,
} from "@/lib/messenger/format";
import { triggerHaptic } from "@/lib/messenger/haptics";
import { cn } from "@/lib/utils";

const SWIPE_REVEAL_WIDTH = 192; // 3 actions × 64px
const SWIPE_SNAP_THRESHOLD = 72;

export interface ChatListItemProps {
  conversation: ConversationSummary;
  currentUserId: string;
  isActive: boolean;
  isOnline: boolean;
  typingPreview?: string | null;
  href?: string;
  onSelect?: (conversationId: string) => void;
  onUpdatePreference: (
    conversationId: string,
    patch: Partial<
      Pick<ConversationSummary, "is_muted" | "is_pinned" | "is_archived">
    >
  ) => void;
  onDelete?: (conversationId: string) => void;
}

function ChatListItemComponent({
  conversation,
  currentUserId,
  isActive,
  isOnline,
  typingPreview = null,
  href,
  onSelect,
  onUpdatePreference,
  onDelete,
}: ChatListItemProps) {
  const display = getConversationDisplay(conversation, currentUserId);
  const unread = Number(conversation.unread_count || 0);

  // Touch swipe-to-reveal state (Archive, Mute, Delete)
  const [swipeX, setSwipeX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const baseOffsetRef = useRef(0);
  const axisLockRef = useRef<"x" | "y" | null>(null);

  let previewText = "No messages yet";
  if (typingPreview) {
    previewText = typingPreview;
  } else if (conversation.last_message) {
    const lm = conversation.last_message;
    const prefix =
      lm.sender_id === currentUserId
        ? "You: "
        : conversation.is_group && lm.sender_name
        ? `${lm.sender_name.split(" ")[0]}: `
        : "";

    if (lm.deleted_at) {
      previewText = `${prefix}Message deleted`;
    } else if (lm.content) {
      previewText = `${prefix}${lm.content}`;
    } else if (lm.attachment_count > 0) {
      previewText = `${prefix}${
        lm.attachment_count > 1
          ? `${lm.attachment_count} attachments`
          : "Attachment"
      }`;
    }
  }

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    startXRef.current = touch.clientX;
    startYRef.current = touch.clientY;
    baseOffsetRef.current = swipeX;
    axisLockRef.current = null;
    setIsSwiping(true);
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    const dx = touch.clientX - startXRef.current;
    const dy = touch.clientY - startYRef.current;

    if (!axisLockRef.current) {
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
        axisLockRef.current = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      } else {
        return;
      }
    }

    if (axisLockRef.current === "y") return;

    const next = Math.min(
      0,
      Math.max(-SWIPE_REVEAL_WIDTH, baseOffsetRef.current + dx)
    );
    setSwipeX(next);
  };

  const handleTouchEnd = () => {
    setIsSwiping(false);
    if (axisLockRef.current !== "x") return;

    if (swipeX < -SWIPE_SNAP_THRESHOLD) {
      if (baseOffsetRef.current === 0) triggerHaptic(10);
      setSwipeX(-SWIPE_REVEAL_WIDTH);
    } else {
      setSwipeX(0);
    }
    axisLockRef.current = null;
  };

  const closeSwipe = () => setSwipeX(0);

  const rowContent = (
    <div className="flex items-center gap-3 flex-1 min-w-0">
      <Avatar
        src={display.avatar}
        name={display.title}
        size="md"
        isOnline={isOnline}
        showPresence={!conversation.is_group}
        isGroup={conversation.is_group}
      />

      <div className="flex-1 min-w-0">
        {/* Level 1: Name + Timestamp */}
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[16px] leading-[22px] font-semibold text-ink-primary truncate">
              {display.title}
            </span>
            {conversation.is_muted ? (
              <BellOff
                className="w-3.5 h-3.5 text-ink-tertiary shrink-0"
                strokeWidth={1.5}
                aria-label="Muted"
              />
            ) : null}
          </div>

          <span
            className={cn(
              "text-[12px] leading-[16px] tabular-nums shrink-0",
              unread > 0 && !conversation.is_muted
                ? "text-brand-text font-semibold"
                : "text-ink-tertiary"
            )}
          >
            {formatSidebarTimestamp(
              conversation.last_message_at || conversation.created_at
            )}
          </span>
        </div>

        {/* Level 2: Last message preview + Unread badge / Pin */}
        <div className="flex items-center justify-between gap-2 mt-0.5">
          <p
            className={cn(
              "text-[14px] leading-[20px] truncate",
              typingPreview
                ? "text-brand-text font-semibold"
                : unread > 0
                ? "text-ink-primary font-semibold"
                : "text-ink-secondary font-normal"
            )}
          >
            {previewText}
          </p>

          <div className="flex items-center gap-1.5 shrink-0">
            {conversation.is_pinned && unread === 0 ? (
              <Pin
                className="w-3.5 h-3.5 text-ink-tertiary"
                strokeWidth={1.5}
                aria-label="Pinned"
              />
            ) : null}
            {unread > 0 ? (
              <Badge
                variant={conversation.is_muted ? "muted" : "accent"}
                aria-label={`${unread} unread messages`}
              >
                {unread > 99 ? "99+" : unread}
              </Badge>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );

  const showSwipeTray = swipeX < 0 || isSwiping;

  return (
    <div className="relative mx-2 overflow-hidden rounded-[12px]">
      {/* Swipe-revealed action tray (only mounted/visible while swiping to prevent bleed-through) */}
      {showSwipeTray ? (
        <div
          aria-hidden={swipeX === 0}
          className="absolute inset-y-0 right-0 flex items-stretch"
          style={{ width: `${SWIPE_REVEAL_WIDTH}px` }}
        >
          <button
            type="button"
            tabIndex={swipeX < 0 ? 0 : -1}
            onClick={() => {
              triggerHaptic(8);
              onUpdatePreference(conversation.id, {
                is_muted: !conversation.is_muted,
              });
              closeSwipe();
            }}
            className="flex flex-col items-center justify-center w-16 gap-1 bg-surface-subtle text-ink-primary hover:bg-surface-hover transition-colors text-[12px]"
            aria-label={conversation.is_muted ? "Unmute" : "Mute"}
          >
            {conversation.is_muted ? (
              <Bell className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <BellOff className="w-4 h-4" strokeWidth={1.5} />
            )}
            <span>{conversation.is_muted ? "Unmute" : "Mute"}</span>
          </button>

          <button
            type="button"
            tabIndex={swipeX < 0 ? 0 : -1}
            onClick={() => {
              triggerHaptic(8);
              onUpdatePreference(conversation.id, {
                is_archived: !conversation.is_archived,
              });
              closeSwipe();
            }}
            className="flex flex-col items-center justify-center w-16 gap-1 bg-brand text-brand-foreground hover:bg-brand-hover transition-colors text-[12px]"
            aria-label={conversation.is_archived ? "Unarchive" : "Archive"}
          >
            {conversation.is_archived ? (
              <ArchiveRestore className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <Archive className="w-4 h-4" strokeWidth={1.5} />
            )}
            <span>{conversation.is_archived ? "Restore" : "Archive"}</span>
          </button>

          <button
            type="button"
            tabIndex={swipeX < 0 ? 0 : -1}
            onClick={() => {
              triggerHaptic([10, 30, 10]);
              if (onDelete) {
                onDelete(conversation.id);
              } else {
                onUpdatePreference(conversation.id, { is_archived: true });
              }
              closeSwipe();
            }}
            className="flex flex-col items-center justify-center w-16 gap-1 bg-danger text-white hover:opacity-90 transition-opacity text-[12px]"
            aria-label="Delete conversation"
          >
            <Trash2 className="w-4 h-4" strokeWidth={1.5} />
            <span>Delete</span>
          </button>
        </div>
      ) : null}

      {/* Foreground opaque interactive row */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          transform: `translateX(${swipeX}px)`,
          transition: isSwiping
            ? "none"
            : "transform 220ms cubic-bezier(0.32, 0.72, 0, 1)",
        }}
        className={cn(
          "group relative flex items-center px-3 py-3 min-h-[72px] rounded-[12px]",
          "transition-colors duration-150 ease-out",
          isActive
            ? "bg-surface-active"
            : "bg-surface hover:bg-surface-subtle"
        )}
      >
        {href && !onSelect ? (
          <Link
            href={href}
            aria-current={isActive ? "page" : undefined}
            onClick={() => {
              if (swipeX !== 0) closeSwipe();
            }}
            className="flex items-center flex-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 rounded-[8px]"
          >
            {rowContent}
          </Link>
        ) : (
          <button
            type="button"
            aria-current={isActive ? "page" : undefined}
            onClick={() => {
              if (swipeX !== 0) {
                closeSwipe();
                return;
              }
              triggerHaptic(6);
              onSelect?.(conversation.id);
            }}
            className="flex items-center flex-1 min-w-0 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 rounded-[8px]"
          >
            {rowContent}
          </button>
        )}

        {/* Desktop hover/focus floating overflow trigger (keeps timestamps flush right at rest) */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Conversation options for ${display.title}`}
              className="hidden sm:flex absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 items-center justify-center rounded-full bg-surface border border-hairline shadow-subtle opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto focus:opacity-100 focus:pointer-events-auto data-[state=open]:opacity-100 data-[state=open]:pointer-events-auto transition-opacity text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle shrink-0"
            >
              <MoreHorizontal className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-44 p-1 bg-surface border border-hairline shadow-float rounded-[12px]"
          >
            <DropdownMenuItem
              onClick={() =>
                onUpdatePreference(conversation.id, {
                  is_pinned: !conversation.is_pinned,
                })
              }
              className="cursor-pointer rounded-[8px] px-2.5 py-2 text-[14px] text-ink-primary"
            >
              {conversation.is_pinned ? (
                <>
                  <PinOff className="mr-2.5 h-4 w-4 text-ink-secondary" strokeWidth={1.5} />
                  Unpin
                </>
              ) : (
                <>
                  <Pin className="mr-2.5 h-4 w-4 text-ink-secondary" strokeWidth={1.5} />
                  Pin chat
                </>
              )}
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() =>
                onUpdatePreference(conversation.id, {
                  is_muted: !conversation.is_muted,
                })
              }
              className="cursor-pointer rounded-[8px] px-2.5 py-2 text-[14px] text-ink-primary"
            >
              {conversation.is_muted ? (
                <>
                  <Bell className="mr-2.5 h-4 w-4 text-ink-secondary" strokeWidth={1.5} />
                  Unmute
                </>
              ) : (
                <>
                  <BellOff className="mr-2.5 h-4 w-4 text-ink-secondary" strokeWidth={1.5} />
                  Mute
                </>
              )}
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() =>
                onUpdatePreference(conversation.id, {
                  is_archived: !conversation.is_archived,
                })
              }
              className="cursor-pointer rounded-[8px] px-2.5 py-2 text-[14px] text-ink-primary"
            >
              {conversation.is_archived ? (
                <>
                  <ArchiveRestore className="mr-2.5 h-4 w-4 text-ink-secondary" strokeWidth={1.5} />
                  Unarchive
                </>
              ) : (
                <>
                  <Archive className="mr-2.5 h-4 w-4 text-ink-secondary" strokeWidth={1.5} />
                  Archive
                </>
              )}
            </DropdownMenuItem>

            {onDelete ? (
              <>
                <DropdownMenuSeparator className="my-1 bg-hairline" />
                <DropdownMenuItem
                  onClick={() => onDelete(conversation.id)}
                  className="cursor-pointer rounded-[8px] px-2.5 py-2 text-[14px] text-danger focus:text-danger focus:bg-danger-soft"
                >
                  <Trash2 className="mr-2.5 h-4 w-4" strokeWidth={1.5} />
                  Delete
                </DropdownMenuItem>
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

export const ChatListItem = memo(ChatListItemComponent);
