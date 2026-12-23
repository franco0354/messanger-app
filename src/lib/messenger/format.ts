import {
  differenceInMinutes,
  format,
  isSameDay,
  isToday,
  isYesterday,
  parseISO,
} from "date-fns";
import type { ConversationSummary, MessageItem } from "./types";

export function formatSidebarTimestamp(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = parseISO(iso);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const mins = differenceInMinutes(now, date);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m`;
  if (isToday(date)) return format(date, "h:mm a");
  if (isYesterday(date)) return "Yesterday";
  if (date.getFullYear() === now.getFullYear()) {
    return format(date, "MMM d");
  }
  return format(date, "MMM d, yyyy");
}

export function formatMessageTime(iso: string): string {
  const date = parseISO(iso);
  if (Number.isNaN(date.getTime())) return "";
  return format(date, "h:mm a");
}

export function formatDateSeparator(iso: string): string {
  const date = parseISO(iso);
  if (Number.isNaN(date.getTime())) return "";
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  if (date.getFullYear() === new Date().getFullYear()) {
    return format(date, "MMM d");
  }
  return format(date, "MMM d, yyyy");
}

export function isDifferentDay(prevIso: string | undefined, currIso: string): boolean {
  if (!prevIso) return true;
  const prev = parseISO(prevIso);
  const curr = parseISO(currIso);
  if (Number.isNaN(prev.getTime()) || Number.isNaN(curr.getTime())) return false;
  return !isSameDay(prev, curr);
}

/**
 * Group consecutive messages from the same sender within a 5-minute window
 * on the same calendar day.
 */
export function shouldGroupMessages(
  prev: MessageItem | undefined,
  curr: MessageItem
): boolean {
  if (!prev) return false;
  if (prev.sender_id !== curr.sender_id) return false;
  if (isDifferentDay(prev.created_at, curr.created_at)) return false;

  const prevDate = parseISO(prev.created_at);
  const currDate = parseISO(curr.created_at);
  return Math.abs(differenceInMinutes(currDate, prevDate)) <= 5;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getConversationDisplay(
  conv: ConversationSummary,
  currentUserId: string
): {
  title: string;
  avatar: string | null;
  initials: string;
  otherUserId: string | null;
  otherUserLink: string | null;
  memberCount: number;
} {
  if (conv.is_group) {
    const title = conv.name?.trim() || "Group Chat";
    return {
      title,
      avatar: conv.avatar_url,
      initials: title.slice(0, 2).toUpperCase(),
      otherUserId: null,
      otherUserLink: null,
      memberCount: conv.participants.length,
    };
  }

  const other = conv.participants.find((p) => p.user_id !== currentUserId);
  const title = other?.username || "Direct Message";
  return {
    title,
    avatar: other?.profile_picture ?? null,
    initials: title.slice(0, 2).toUpperCase(),
    otherUserId: other?.user_id ?? null,
    otherUserLink: other?.user_link ?? null,
    memberCount: conv.participants.length,
  };
}

export interface TextSegment {
  type: "text" | "link";
  value: string;
  href?: string;
}

const URL_REGEX = /(https?:\/\/[^\s<>"'`]+)/gi;

/**
 * XSS-safe URL tokenizer. Never produces raw HTML; only allows http/https links.
 */
export function parseMessageSegments(text: string): TextSegment[] {
  if (!text) return [];

  const segments: TextSegment[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(URL_REGEX)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      segments.push({ type: "text", value: text.slice(lastIndex, index) });
    }

    let rawUrl = match[0];
    let trailing = "";
    // Strip trailing sentence punctuation from detected URLs
    while (/[.,!?;:)\]]$/.test(rawUrl)) {
      trailing = rawUrl.slice(-1) + trailing;
      rawUrl = rawUrl.slice(0, -1);
    }

    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        segments.push({ type: "link", value: rawUrl, href: parsed.toString() });
      } else {
        segments.push({ type: "text", value: rawUrl });
      }
    } catch {
      segments.push({ type: "text", value: rawUrl });
    }

    if (trailing) {
      segments.push({ type: "text", value: trailing });
    }

    lastIndex = index + match[0].length;
  }

  if (lastIndex < text.length) {
    segments.push({ type: "text", value: text.slice(lastIndex) });
  }

  return segments;
}
