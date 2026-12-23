"use client";

import { memo } from "react";
import Link from "next/link";
import {
  Archive,
  ArchiveRestore,
  Bell,
  BellOff,
  MoreHorizontal,
  Pin,
  PinOff,
  Users,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ConversationSummary } from "@/lib/messenger/types";
import {
  formatSidebarTimestamp,
  getConversationDisplay,
} from "@/lib/messenger/format";

interface ConversationItemProps {
  conversation: ConversationSummary;
  currentUserId: string;
  isActive: boolean;
  isOnline: boolean;
  onUpdatePreference: (
    conversationId: string,
    patch: Partial<Pick<ConversationSummary, "is_muted" | "is_pinned" | "is_archived">>
  ) => void;
}

function ConversationItemComponent({
  conversation,
  currentUserId,
  isActive,
  isOnline,
  onUpdatePreference,
}: ConversationItemProps) {
  const display = getConversationDisplay(conversation, currentUserId);
  const unread = Number(conversation.unread_count || 0);

  let previewText = "No messages yet";
  if (conversation.last_message) {
    const lm = conversation.last_message;
    const prefix =
      lm.sender_id === currentUserId
        ? "You: "
        : conversation.is_group && lm.sender_name
        ? `${lm.sender_name}: `
        : "";

    if (lm.deleted_at) {
      previewText = `${prefix}This message was deleted`;
    } else if (lm.content) {
      previewText = `${prefix}${lm.content}`;
    } else if (lm.attachment_count > 0) {
      previewText = `${prefix}${
        lm.attachment_count > 1
          ? `Sent ${lm.attachment_count} attachments`
          : "Sent an attachment"
      }`;
    }
  }

  return (
    <div
      className={`group relative flex items-center gap-3 px-3 py-2.5 mx-2 rounded-xl transition-colors ${
        isActive
          ? "bg-blue-50 dark:bg-blue-950/50 text-slate-900 dark:text-slate-100"
          : "hover:bg-slate-100/80 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200"
      }`}
    >
      <Link
        href={`/messages/${conversation.id}`}
        aria-current={isActive ? "page" : undefined}
        className="flex items-center gap-3 flex-1 min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
      >
        {/* Avatar */}
        <div className="relative shrink-0">
          {display.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={display.avatar}
              alt={display.title}
              className="w-11 h-11 rounded-full object-cover border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div
              className={`w-11 h-11 rounded-full flex items-center justify-center text-sm font-semibold text-white ${
                conversation.is_group
                  ? "bg-gradient-to-br from-indigo-500 to-purple-600"
                  : "bg-gradient-to-br from-blue-500 to-cyan-600"
              }`}
            >
              {conversation.is_group ? (
                <Users className="w-5 h-5" />
              ) : (
                display.initials
              )}
            </div>
          )}

          {!conversation.is_group && (
            <span
              aria-label={isOnline ? "Online" : "Offline"}
              className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-slate-950 ${
                isOnline ? "bg-emerald-500" : "bg-slate-400 dark:bg-slate-600"
              }`}
            />
          )}
        </div>

        {/* Name + preview */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className={`text-sm truncate ${
                  unread > 0 ? "font-semibold" : "font-medium"
                }`}
              >
                {display.title}
              </span>
              {conversation.is_pinned && (
                <Pin
                  className="w-3 h-3 text-blue-500 shrink-0"
                  aria-label="Pinned"
                />
              )}
              {conversation.is_muted && (
                <BellOff
                  className="w-3 h-3 text-slate-400 shrink-0"
                  aria-label="Muted"
                />
              )}
            </div>
            <span className="text-[11px] text-slate-400 dark:text-slate-500 shrink-0">
              {formatSidebarTimestamp(
                conversation.last_message_at || conversation.created_at
              )}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 mt-0.5">
            <p
              className={`text-xs truncate ${
                unread > 0
                  ? "text-slate-900 dark:text-slate-100 font-medium"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              {previewText}
            </p>
            {unread > 0 && (
              <span
                aria-label={`${unread} unread messages`}
                className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold flex items-center justify-center shrink-0 ${
                  conversation.is_muted
                    ? "bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                    : "bg-blue-600 text-white"
                }`}
              >
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </div>
        </div>
      </Link>

      {/* Actions menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Conversation options for ${display.title}`}
            className="p-1 rounded-lg opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity text-slate-400 hover:text-slate-700 hover:bg-slate-200/80 dark:hover:text-slate-200 dark:hover:bg-slate-700/80"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
        >
          <DropdownMenuItem
            onClick={() =>
              onUpdatePreference(conversation.id, {
                is_pinned: !conversation.is_pinned,
              })
            }
            className="cursor-pointer"
          >
            {conversation.is_pinned ? (
              <>
                <PinOff className="mr-2 h-4 w-4" />
                Unpin
              </>
            ) : (
              <>
                <Pin className="mr-2 h-4 w-4" />
                Pin to top
              </>
            )}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() =>
              onUpdatePreference(conversation.id, {
                is_muted: !conversation.is_muted,
              })
            }
            className="cursor-pointer"
          >
            {conversation.is_muted ? (
              <>
                <Bell className="mr-2 h-4 w-4" />
                Unmute
              </>
            ) : (
              <>
                <BellOff className="mr-2 h-4 w-4" />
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
            className="cursor-pointer"
          >
            {conversation.is_archived ? (
              <>
                <ArchiveRestore className="mr-2 h-4 w-4" />
                Unarchive
              </>
            ) : (
              <>
                <Archive className="mr-2 h-4 w-4" />
                Archive
              </>
            )}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export const ConversationItem = memo(ConversationItemComponent);
