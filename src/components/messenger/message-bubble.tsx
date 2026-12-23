"use client";

import { memo, useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCheck,
  Clock,
  Pencil,
  Reply,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import type {
  MessageDeliveryStatus,
  MessageItem as MessageItemType,
} from "@/lib/messenger/types";
import { formatMessageTime, parseMessageSegments } from "@/lib/messenger/format";
import { Avatar } from "@/components/ui/avatar";
import { AttachmentPreview } from "./attachment-preview";
import { EmojiPicker } from "./emoji-picker";
import { triggerHaptic } from "@/lib/messenger/haptics";
import { cn } from "@/lib/utils";

export interface MessageBubbleProps {
  message: MessageItemType;
  isOwn: boolean;
  isFirstInGroup: boolean;
  isLastInGroup: boolean;
  isGroupChat: boolean;
  currentUserId: string;
  deliveryStatus: MessageDeliveryStatus;
  animateEntrance?: boolean;
  onReply: (message: MessageItemType) => void;
  onEdit: (messageId: string, content: string) => void;
  onDelete: (messageId: string) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onRetry: (message: MessageItemType) => void;
  onDismissFailed: (clientId: string) => void;
  onOpenMobileActions?: (message: MessageItemType) => void;
}

/**
 * Computes crisp iMessage/Telegram-style bubble corner radii for grouped messages:
 * 20px outer corners, tight 6px inner corners between adjacent bubbles in a cluster.
 */
function getBubbleRadiusClass(
  isOwn: boolean,
  isFirst: boolean,
  isLast: boolean
): string {
  if (isFirst && isLast) {
    return isOwn
      ? "rounded-[20px] rounded-br-[6px]"
      : "rounded-[20px] rounded-bl-[6px]";
  }
  if (isFirst) {
    return isOwn
      ? "rounded-[20px] rounded-br-[6px]"
      : "rounded-[20px] rounded-bl-[6px]";
  }
  if (isLast) {
    return isOwn
      ? "rounded-[20px] rounded-tr-[6px]"
      : "rounded-[20px] rounded-tl-[6px]";
  }
  return isOwn
    ? "rounded-[20px] rounded-r-[6px]"
    : "rounded-[20px] rounded-l-[6px]";
}

function MessageBubbleComponent({
  message,
  isOwn,
  isFirstInGroup,
  isLastInGroup,
  isGroupChat,
  currentUserId,
  deliveryStatus,
  animateEntrance = false,
  onReply,
  onEdit,
  onDelete,
  onToggleReaction,
  onRetry,
  onDismissFailed,
  onOpenMobileActions,
}: MessageBubbleProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState(message.content ?? "");
  const [showMetaOverride, setShowMetaOverride] = useState(false);

  const isDeleted = Boolean(message.deleted_at);
  const isTemp = message.id.startsWith("temp-");
  const hasAttachments = message.attachments.length > 0;
  const isMediaOnly =
    !isDeleted &&
    !message.content &&
    !message.reply_to &&
    hasAttachments &&
    message.attachments.every((a) => a.type === "image" || a.type === "video");

  const groupedReactions = useMemo(() => {
    const map = new Map<
      string,
      { emoji: string; count: number; reactedByMe: boolean }
    >();
    for (const r of message.reactions) {
      const existing = map.get(r.emoji);
      if (existing) {
        existing.count += 1;
        if (r.user_id === currentUserId) existing.reactedByMe = true;
      } else {
        map.set(r.emoji, {
          emoji: r.emoji,
          count: 1,
          reactedByMe: r.user_id === currentUserId,
        });
      }
    }
    return Array.from(map.values());
  }, [message.reactions, currentUserId]);

  const segments = useMemo(
    () => (message.content ? parseMessageSegments(message.content) : []),
    [message.content]
  );

  const handleSaveEdit = () => {
    const trimmed = editDraft.trim();
    if (!trimmed || trimmed === message.content) {
      setIsEditing(false);
      return;
    }
    onEdit(message.id, trimmed);
    setIsEditing(false);
  };

  const renderStatusIcon = () => {
    if (!isOwn) return null;
    switch (deliveryStatus) {
      case "sending":
        return (
          <Clock
            className="w-3 h-3 text-ink-tertiary"
            strokeWidth={1.5}
            aria-label="Sending"
          />
        );
      case "sent":
        return (
          <Check
            className="w-3.5 h-3.5 text-ink-tertiary"
            strokeWidth={1.5}
            aria-label="Sent"
          />
        );
      case "delivered":
        return (
          <CheckCheck
            className="w-3.5 h-3.5 text-ink-tertiary"
            strokeWidth={1.5}
            aria-label="Delivered"
          />
        );
      case "seen":
        return (
          <CheckCheck
            className="w-3.5 h-3.5 text-brand-text"
            strokeWidth={1.75}
            aria-label="Read"
          />
        );
      case "failed":
        return (
          <AlertCircle
            className="w-3.5 h-3.5 text-danger"
            strokeWidth={1.5}
            aria-label="Failed to send"
          />
        );
    }
  };

  const showMetadata =
    isLastInGroup ||
    showMetaOverride ||
    deliveryStatus === "failed" ||
    deliveryStatus === "sending";

  const radiusClass = getBubbleRadiusClass(isOwn, isFirstInGroup, isLastInGroup);

  return (
    <div
      className={cn(
        "group flex items-end gap-2 px-4 sm:px-6",
        isOwn ? "justify-end" : "justify-start",
        isFirstInGroup ? "mt-4" : "mt-[3px]",
        animateEntrance ? (isOwn ? "animate-msg-sent" : "animate-msg-in") : ""
      )}
    >
      {/* Single bottom-aligned avatar per incoming message group */}
      {!isOwn ? (
        <div className="w-7 shrink-0">
          {isLastInGroup ? (
            <Avatar
              src={message.sender_avatar}
              name={message.sender_name}
              size="xs"
            />
          ) : null}
        </div>
      ) : null}

      <div
        className={cn(
          "flex flex-col min-w-0 max-w-[82%] sm:max-w-[66%]",
          isOwn ? "items-end" : "items-start"
        )}
      >
        {/* Sender name only on the first bubble of a group chat cluster */}
        {!isOwn && isFirstInGroup && isGroupChat ? (
          <span className="text-[12px] leading-[16px] font-semibold text-ink-secondary ml-3 mb-1">
            {message.sender_name}
          </span>
        ) : null}

        <div
          className={cn(
            "flex items-center gap-1.5 min-w-0 max-w-full",
            isOwn ? "flex-row-reverse" : "flex-row"
          )}
        >
          {/* Message Bubble */}
          <div
            onClick={(e) => {
              if (isEditing) return;
              // Do not hijack clicks on links, buttons, or audio controls inside bubble
              if ((e.target as HTMLElement).closest("a, button, video, audio")) {
                return;
              }
              if (
                onOpenMobileActions &&
                !isDeleted &&
                !isTemp &&
                typeof window !== "undefined" &&
                window.innerWidth < 640
              ) {
                triggerHaptic(8);
                onOpenMobileActions(message);
                return;
              }
              if (!isLastInGroup) {
                setShowMetaOverride((v) => !v);
              }
            }}
            className={cn(
              "relative min-w-0 max-w-full transition-opacity duration-150",
              radiusClass,
              deliveryStatus === "sending" ? "opacity-75" : "opacity-100",
              isMediaOnly ? "p-1" : "px-3.5 py-2.5",
              isDeleted
                ? "bg-surface-subtle text-ink-tertiary italic border border-dashed border-hairline-strong"
                : isOwn
                ? "bg-brand text-brand-foreground"
                : "bg-bubble-in text-ink-primary"
            )}
          >
            {/* Reply Quote Block */}
            {!isDeleted && message.reply_to ? (
              <div
                className={cn(
                  "mb-2 px-2.5 py-1.5 rounded-[10px] border-l-2 text-[12px] leading-[16px] min-w-0 max-w-full overflow-hidden",
                  isOwn
                    ? "bg-white/14 border-white/75 text-white"
                    : "bg-surface/75 border-brand text-ink-secondary"
                )}
              >
                <p
                  className={cn(
                    "font-semibold truncate",
                    isOwn ? "text-white" : "text-ink-primary"
                  )}
                >
                  {message.reply_to.sender_name}
                </p>
                <p className="truncate opacity-85 mt-0.5">
                  {message.reply_to.deleted_at
                    ? "Message deleted"
                    : message.reply_to.content || "Attachment"}
                </p>
              </div>
            ) : null}

            {/* Message Body or Inline Editor */}
            {isDeleted ? (
              <span className="text-[14px] leading-[20px]">Message deleted</span>
            ) : isEditing ? (
              <div className="min-w-[220px] space-y-2">
                <textarea
                  value={editDraft}
                  onChange={(e) => setEditDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSaveEdit();
                    } else if (e.key === "Escape") {
                      setIsEditing(false);
                      setEditDraft(message.content ?? "");
                    }
                  }}
                  aria-label="Edit message"
                  autoFocus
                  rows={2}
                  className="w-full rounded-[10px] bg-surface text-ink-primary px-3 py-2 text-[15px] leading-[1.4] focus:outline-none focus:ring-2 focus:ring-white/60 resize-none"
                />
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditing(false);
                      setEditDraft(message.content ?? "");
                    }}
                    className="px-3 py-1 text-[12px] font-semibold rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEdit}
                    className="px-3 py-1 text-[12px] font-semibold rounded-full bg-white text-brand hover:opacity-95 transition-opacity"
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <>
                {segments.length > 0 ? (
                  <p className="text-[15px] leading-[1.4] tracking-[-0.006em] whitespace-pre-wrap break-words">
                    {segments.map((seg, i) =>
                      seg.type === "link" && seg.href ? (
                        <a
                          key={i}
                          href={seg.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className={cn(
                            "underline underline-offset-2 break-all",
                            isOwn
                              ? "text-white/95 hover:text-white"
                              : "text-brand-text hover:opacity-80"
                          )}
                        >
                          {seg.value}
                        </a>
                      ) : (
                        <span key={i}>{seg.value}</span>
                      )
                    )}
                  </p>
                ) : null}

                <AttachmentPreview
                  attachments={message.attachments}
                  isOwn={isOwn}
                  hasText={segments.length > 0}
                />
              </>
            )}
          </div>

          {/* Desktop hover/focus actions */}
          {!isDeleted && !isTemp && !isEditing ? (
            <div
              className="hidden sm:flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150"
              aria-label="Message actions"
            >
              <EmojiPicker
                align={isOwn ? "end" : "start"}
                onSelect={(emoji) => {
                  triggerHaptic(6);
                  onToggleReaction(message.id, emoji);
                }}
              />
              <button
                type="button"
                aria-label="Reply to message"
                onClick={() => onReply(message)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-ink-secondary hover:text-ink-primary hover:bg-surface-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
              >
                <Reply className="w-4 h-4" strokeWidth={1.5} />
              </button>
              {isOwn && message.content ? (
                <button
                  type="button"
                  aria-label="Edit message"
                  onClick={() => {
                    setEditDraft(message.content ?? "");
                    setIsEditing(true);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-ink-secondary hover:text-ink-primary hover:bg-surface-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
                >
                  <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              ) : null}
              {isOwn ? (
                <button
                  type="button"
                  aria-label="Delete message"
                  onClick={() => onDelete(message.id)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-ink-secondary hover:text-danger hover:bg-danger-soft transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/50"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Reactions Pill Row */}
        {!isDeleted && groupedReactions.length > 0 ? (
          <div
            className={cn(
              "flex flex-wrap gap-1 mt-1",
              isOwn ? "justify-end" : "justify-start"
            )}
          >
            {groupedReactions.map((rx) => (
              <button
                key={rx.emoji}
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  onToggleReaction(message.id, rx.emoji);
                }}
                aria-label={`${rx.emoji} reaction, count ${rx.count}${
                  rx.reactedByMe ? ", selected" : ""
                }`}
                className={cn(
                  "inline-flex items-center gap-1 px-2 h-6 rounded-full text-[12px] border transition-all duration-150 ease-out active:scale-95 cursor-pointer",
                  rx.reactedByMe
                    ? "bg-brand-soft border-brand/40 text-brand-text font-semibold"
                    : "bg-surface border-hairline text-ink-secondary hover:bg-surface-subtle"
                )}
              >
                <span className="leading-none">{rx.emoji}</span>
                {rx.count > 1 ? (
                  <span className="tabular-nums leading-none">{rx.count}</span>
                ) : null}
              </button>
            ))}
          </div>
        ) : null}

        {/* Metadata row (timestamp + edited + read receipt) shown cleanly at group end */}
        {showMetadata ? (
          <div
            className={cn(
              "flex items-center gap-1.5 mt-1 px-1 text-[12px] leading-[16px] text-ink-tertiary tabular-nums",
              isOwn ? "justify-end" : "justify-start"
            )}
          >
            <span>{formatMessageTime(message.created_at)}</span>
            {message.edited_at && !isDeleted ? <span>· Edited</span> : null}
            {renderStatusIcon()}

            {deliveryStatus === "failed" ? (
              <span className="inline-flex items-center gap-1.5 ml-1 text-danger">
                <span>Not sent</span>
                <button
                  type="button"
                  onClick={() => onRetry(message)}
                  className="inline-flex items-center gap-0.5 font-semibold underline underline-offset-2"
                >
                  <RotateCcw className="w-3 h-3" strokeWidth={1.5} />
                  Retry
                </button>
                <button
                  type="button"
                  aria-label="Dismiss failed message"
                  onClick={() =>
                    onDismissFailed(message.client_id ?? message.id)
                  }
                  className="hover:opacity-80"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export const MessageBubble = memo(MessageBubbleComponent);
