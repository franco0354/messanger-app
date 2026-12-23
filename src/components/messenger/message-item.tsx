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
import { AttachmentPreview } from "./attachment-preview";
import { EmojiPicker } from "./emoji-picker";

interface MessageItemProps {
  message: MessageItemType;
  isOwn: boolean;
  isGrouped: boolean;
  isGroupChat: boolean;
  currentUserId: string;
  deliveryStatus: MessageDeliveryStatus;
  onReply: (message: MessageItemType) => void;
  onEdit: (messageId: string, content: string) => void;
  onDelete: (messageId: string) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onRetry: (message: MessageItemType) => void;
  onDismissFailed: (clientId: string) => void;
}

function MessageItemComponent({
  message,
  isOwn,
  isGrouped,
  isGroupChat,
  currentUserId,
  deliveryStatus,
  onReply,
  onEdit,
  onDelete,
  onToggleReaction,
  onRetry,
  onDismissFailed,
}: MessageItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState(message.content ?? "");

  const isDeleted = Boolean(message.deleted_at);
  const isTemp = message.id.startsWith("temp-");

  // Group reactions by emoji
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
            className="w-3 h-3 text-slate-400"
            aria-label="Sending"
          />
        );
      case "sent":
        return (
          <Check
            className="w-3.5 h-3.5 text-slate-400"
            aria-label="Sent"
          />
        );
      case "delivered":
        return (
          <CheckCheck
            className="w-3.5 h-3.5 text-slate-400"
            aria-label="Delivered"
          />
        );
      case "seen":
        return (
          <CheckCheck
            className="w-3.5 h-3.5 text-blue-500"
            aria-label="Seen"
          />
        );
      case "failed":
        return (
          <AlertCircle
            className="w-3.5 h-3.5 text-red-500"
            aria-label="Failed to send"
          />
        );
    }
  };

  return (
    <div
      className={`group flex items-end gap-2 px-3 sm:px-5 ${
        isOwn ? "justify-end" : "justify-start"
      } ${isGrouped ? "mt-0.5" : "mt-3.5"}`}
    >
      {/* Avatar column for incoming messages */}
      {!isOwn && (
        <div className="w-8 shrink-0">
          {!isGrouped ? (
            message.sender_avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={message.sender_avatar}
                alt={message.sender_name}
                className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-xs font-semibold flex items-center justify-center">
                {message.sender_name.slice(0, 2).toUpperCase()}
              </div>
            )
          ) : null}
        </div>
      )}

      <div
        className={`flex flex-col max-w-[78%] sm:max-w-[68%] ${
          isOwn ? "items-end" : "items-start"
        }`}
      >
        {/* Sender name in group chats when not grouped */}
        {!isOwn && !isGrouped && isGroupChat && (
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 ml-1 mb-1">
            {message.sender_name}
          </span>
        )}

        <div
          className={`flex items-center gap-1.5 ${
            isOwn ? "flex-row-reverse" : "flex-row"
          }`}
        >
          {/* Bubble */}
          <div
            className={`relative rounded-2xl px-3.5 py-2 text-sm shadow-xs transition-opacity ${
              deliveryStatus === "sending" ? "opacity-75" : "opacity-100"
            } ${
              isDeleted
                ? "bg-slate-100 dark:bg-slate-800/60 border border-dashed border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 italic"
                : isOwn
                ? "bg-blue-600 text-white rounded-br-md"
                : "bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700/80 rounded-bl-md"
            }`}
          >
            {/* Reply quote preview */}
            {!isDeleted && message.reply_to && (
              <div
                className={`mb-2 px-2.5 py-1.5 rounded-lg border-l-2 text-xs ${
                  isOwn
                    ? "bg-blue-700/60 border-blue-200 text-blue-50"
                    : "bg-slate-100 dark:bg-slate-700/60 border-blue-500 text-slate-600 dark:text-slate-300"
                }`}
              >
                <p className="font-semibold truncate">
                  {message.reply_to.sender_name}
                </p>
                <p className="truncate opacity-85">
                  {message.reply_to.deleted_at
                    ? "This message was deleted"
                    : message.reply_to.content || "Attachment"}
                </p>
              </div>
            )}

            {/* Content or Inline Edit */}
            {isDeleted ? (
              <span>This message was deleted</span>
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
                  className="w-full rounded-lg bg-white/95 dark:bg-slate-900 text-slate-900 dark:text-slate-100 px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
                />
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditing(false);
                      setEditDraft(message.content ?? "");
                    }}
                    className="px-2 py-1 text-xs rounded-md bg-white/15 hover:bg-white/25 text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEdit}
                    className="px-2.5 py-1 text-xs font-medium rounded-md bg-white text-blue-700 hover:bg-blue-50"
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <>
                {segments.length > 0 && (
                  <p className="whitespace-pre-wrap break-words leading-relaxed">
                    {segments.map((seg, i) =>
                      seg.type === "link" && seg.href ? (
                        <a
                          key={i}
                          href={seg.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`underline underline-offset-2 break-all ${
                            isOwn
                              ? "text-blue-100 hover:text-white"
                              : "text-blue-600 dark:text-blue-400 hover:text-blue-700"
                          }`}
                        >
                          {seg.value}
                        </a>
                      ) : (
                        <span key={i}>{seg.value}</span>
                      )
                    )}
                  </p>
                )}

                <AttachmentPreview
                  attachments={message.attachments}
                  isOwn={isOwn}
                />
              </>
            )}
          </div>

          {/* Hover / focus-visible action bar */}
          {!isDeleted && !isTemp && !isEditing && (
            <div
              className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity"
              aria-label="Message actions"
            >
              <EmojiPicker
                align={isOwn ? "end" : "start"}
                onSelect={(emoji) => onToggleReaction(message.id, emoji)}
              />
              <button
                type="button"
                aria-label="Reply to message"
                onClick={() => onReply(message)}
                className="p-1.5 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-700/70 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <Reply className="w-3.5 h-3.5" />
              </button>
              {isOwn && message.content && (
                <button
                  type="button"
                  aria-label="Edit message"
                  onClick={() => {
                    setEditDraft(message.content ?? "");
                    setIsEditing(true);
                  }}
                  className="p-1.5 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-700/70 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
              {isOwn && (
                <button
                  type="button"
                  aria-label="Delete message"
                  onClick={() => onDelete(message.id)}
                  className="p-1.5 rounded-full text-slate-500 hover:text-red-600 hover:bg-red-50 dark:text-slate-400 dark:hover:text-red-400 dark:hover:bg-red-950/40 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Reactions bar */}
        {!isDeleted && groupedReactions.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {groupedReactions.map((rx) => (
              <button
                key={rx.emoji}
                type="button"
                onClick={() => onToggleReaction(message.id, rx.emoji)}
                aria-label={`${rx.emoji} reaction, count ${rx.count}${
                  rx.reactedByMe ? ", selected" : ""
                }`}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border transition-colors ${
                  rx.reactedByMe
                    ? "bg-blue-50 dark:bg-blue-950/60 border-blue-400 dark:border-blue-600 text-blue-700 dark:text-blue-300"
                    : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
                }`}
              >
                <span>{rx.emoji}</span>
                <span className="text-[11px] font-medium">{rx.count}</span>
              </button>
            ))}
          </div>
        )}

        {/* Metadata row: time, edited, delivery/seen status, or failed retry */}
        <div
          className={`flex items-center gap-1.5 mt-1 text-[11px] text-slate-400 dark:text-slate-500 ${
            isOwn ? "justify-end" : "justify-start"
          }`}
        >
          <span>{formatMessageTime(message.created_at)}</span>
          {message.edited_at && !isDeleted && (
            <span className="italic">(edited)</span>
          )}
          {renderStatusIcon()}

          {deliveryStatus === "failed" && (
            <span className="inline-flex items-center gap-1.5 ml-1 text-red-500">
              <span>Failed</span>
              <button
                type="button"
                onClick={() => onRetry(message)}
                className="inline-flex items-center gap-0.5 font-medium underline hover:text-red-600"
              >
                <RotateCcw className="w-3 h-3" />
                Retry
              </button>
              <button
                type="button"
                aria-label="Dismiss failed message"
                onClick={() => onDismissFailed(message.client_id ?? message.id)}
                className="hover:text-red-600"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export const MessageItem = memo(MessageItemComponent);
