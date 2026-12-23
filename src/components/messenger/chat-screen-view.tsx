"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type TouchEvent,
} from "react";
import {
  Archive,
  ArrowDown,
  Bell,
  BellOff,
  Copy,
  Info,
  Loader2,
  Lock,
  Phone,
  Pin,
  Reply,
  Trash2,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import type {
  ConversationSummary,
  MessageDeliveryStatus,
  MessageItem as MessageItemType,
  ReplyPreview,
  TypingUser,
  UploadedAttachmentPayload,
} from "@/lib/messenger/types";
import {
  formatDateSeparator,
  getConversationDisplay,
  isDifferentDay,
  shouldGroupMessages,
} from "@/lib/messenger/format";
import { Button } from "@/components/ui/button";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Avatar } from "@/components/ui/avatar";
import { Header } from "./header";
import { MessageBubble } from "./message-bubble";
import { Composer } from "./composer";
import { TypingIndicator } from "./typing-indicator";
import { ChatThreadSkeleton } from "./skeletons";
import { EmptyState } from "./empty-state";
import { QUICK_EMOJIS } from "./emoji-picker";
import { triggerHaptic } from "@/lib/messenger/haptics";
import { cn } from "@/lib/utils";

export interface ChatScreenViewProps {
  conversationId: string;
  conversation: ConversationSummary | null;
  messages: MessageItemType[];
  currentUserId: string;
  onlineUserIds: Set<string>;
  typingUsers: TypingUser[];
  isLoading: boolean;
  isLoadingOlder?: boolean;
  hasMore?: boolean;
  notFoundOrForbidden?: boolean;
  uploadMode?: "server" | "local";
  onBack?: () => void;
  onLoadOlder?: () => Promise<number>;
  onSend: (payload: {
    content: string | null;
    replyTo: ReplyPreview | null;
    attachments: UploadedAttachmentPayload[];
  }) => Promise<void> | void;
  onSendVoiceNote?: (durationSeconds: number) => Promise<void> | void;
  onTyping?: (isTyping: boolean) => void;
  onEdit: (messageId: string, content: string) => void;
  onDelete: (messageId: string) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onRetry: (message: MessageItemType) => void;
  onDismissFailed: (clientId: string) => void;
  onToggleMute?: (conversationId: string, muted: boolean) => void;
  onTogglePin?: (conversationId: string, pinned: boolean) => void;
  onToggleArchive?: (conversationId: string, archived: boolean) => void;
  onDeleteConversation?: (conversationId: string) => void;
  onStartCall?: (kind: "voice" | "video") => void;
}

/**
 * Minimalist Chat Screen:
 * - Glassmorphic sticky Header (avatar, name, live status, minimal actions)
 * - Date separators, tightly grouped MessageBubbles with dynamic corners
 * - Read receipts (✓ ✓✓), replies, reactions, inline image/file/voice previews
 * - Inline animated typing bubble
 * - Smooth scroll anchoring + floating glass scroll-to-latest pill
 * - Glassmorphic pill Composer with morphing Mic/Send button
 * - Mobile edge-swipe back gesture & BottomSheet message/info sheets
 */
export function ChatScreenView({
  conversationId,
  conversation,
  messages,
  currentUserId,
  onlineUserIds,
  typingUsers,
  isLoading,
  isLoadingOlder = false,
  hasMore = false,
  notFoundOrForbidden = false,
  uploadMode = "server",
  onBack,
  onLoadOlder,
  onSend,
  onSendVoiceNote,
  onTyping,
  onEdit,
  onDelete,
  onToggleReaction,
  onRetry,
  onDismissFailed,
  onToggleMute,
  onTogglePin,
  onToggleArchive,
  onDeleteConversation,
  onStartCall,
}: ChatScreenViewProps) {
  const [replyTo, setReplyTo] = useState<ReplyPreview | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [mobileSheetMessage, setMobileSheetMessage] =
    useState<MessageItemType | null>(null);
  const [infoSheetOpen, setInfoSheetOpen] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const messageListInnerRef = useRef<HTMLDivElement>(null);
  const bottomAnchorRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);
  const prevMessageCountRef = useRef(0);
  const isPrependingRef = useRef(false);
  const seenMessageIdsRef = useRef<Set<string>>(new Set());

  // Mobile edge-swipe back gesture
  const edgeSwipeStartXRef = useRef<number | null>(null);
  const edgeSwipeStartYRef = useRef<number | null>(null);

  useEffect(() => {
    setReplyTo(null);
    setMobileSheetMessage(null);
    setInfoSheetOpen(false);
    prevMessageCountRef.current = 0;
    isNearBottomRef.current = true;
    setShowScrollBottom(false);
    seenMessageIdsRef.current = new Set();
  }, [conversationId]);

  // Smooth scroll anchoring to the latest message
  useEffect(() => {
    if (isLoading) return;
    if (isPrependingRef.current) {
      isPrependingRef.current = false;
      prevMessageCountRef.current = messages.length;
      return;
    }

    const isInitialPaint = prevMessageCountRef.current === 0 && messages.length > 0;
    const addedNew = messages.length > prevMessageCountRef.current;
    prevMessageCountRef.current = messages.length;

    if (isInitialPaint) {
      // Seed seen ids so initial history doesn't animate all at once
      messages.forEach((m) => seenMessageIdsRef.current.add(m.client_id ?? m.id));
      bottomAnchorRef.current?.scrollIntoView({ behavior: "instant" as ScrollBehavior });
    } else if (addedNew && isNearBottomRef.current) {
      bottomAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoading]);

  // Keep scroll anchored to bottom when async media (images/videos) settle
  useEffect(() => {
    const inner = messageListInnerRef.current;
    if (!inner || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      if (isNearBottomRef.current && !isPrependingRef.current) {
        const container = scrollContainerRef.current;
        if (container) {
          container.scrollTop = container.scrollHeight;
        }
      }
    });

    observer.observe(inner);
    return () => observer.disconnect();
  }, [conversationId]);

  // Keep typing bubble visible when near bottom
  useEffect(() => {
    if (typingUsers.length > 0 && isNearBottomRef.current) {
      bottomAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [typingUsers.length]);

  const handleScroll = useCallback(async () => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 120;
    isNearBottomRef.current = nearBottom;
    setShowScrollBottom(!nearBottom);

    if (el.scrollTop < 80 && hasMore && !isLoadingOlder && onLoadOlder) {
      const prevHeight = el.scrollHeight;
      const prevTop = el.scrollTop;
      isPrependingRef.current = true;
      const loadedCount = await onLoadOlder();
      if (loadedCount > 0) {
        requestAnimationFrame(() => {
          const container = scrollContainerRef.current;
          if (container) {
            container.scrollTop = container.scrollHeight - prevHeight + prevTop;
          }
        });
      }
    }
  }, [hasMore, isLoadingOlder, onLoadOlder]);

  const scrollToBottom = () => {
    bottomAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
    setShowScrollBottom(false);
    isNearBottomRef.current = true;
  };

  // Edge swipe from left (< 28px) triggers back on mobile
  const handleTouchStart = (e: TouchEvent<HTMLElement>) => {
    const t = e.touches[0];
    if (!t || !onBack || t.clientX > 28) return;
    edgeSwipeStartXRef.current = t.clientX;
    edgeSwipeStartYRef.current = t.clientY;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLElement>) => {
    if (edgeSwipeStartXRef.current === null || edgeSwipeStartYRef.current === null) {
      return;
    }
    const t = e.changedTouches[0];
    if (t) {
      const dx = t.clientX - edgeSwipeStartXRef.current;
      const dy = Math.abs(t.clientY - edgeSwipeStartYRef.current);
      if (dx > 72 && dy < 60 && onBack) {
        triggerHaptic(8);
        onBack();
      }
    }
    edgeSwipeStartXRef.current = null;
    edgeSwipeStartYRef.current = null;
  };

  const otherMaxReadAt = useMemo(() => {
    if (!conversation) return null;
    let maxIso: string | null = null;
    for (const p of conversation.participants) {
      if (p.user_id === currentUserId || !p.last_read_at) continue;
      if (!maxIso || p.last_read_at > maxIso) {
        maxIso = p.last_read_at;
      }
    }
    return maxIso;
  }, [conversation, currentUserId]);

  const getDeliveryStatus = useCallback(
    (msg: MessageItemType): MessageDeliveryStatus => {
      if (msg.status === "sending" || msg.status === "failed") {
        return msg.status;
      }
      if (msg.sender_id !== currentUserId) return "delivered";
      if (msg.status === "seen") return "seen";
      if (otherMaxReadAt && otherMaxReadAt >= msg.created_at) {
        return "seen";
      }
      if (msg.status === "delivered") return "delivered";
      const anyOtherOnline =
        conversation?.participants.some(
          (p) => p.user_id !== currentUserId && onlineUserIds.has(p.user_id)
        ) ?? false;
      return anyOtherOnline ? "delivered" : "sent";
    },
    [currentUserId, otherMaxReadAt, conversation, onlineUserIds]
  );

  const handleReply = useCallback((msg: MessageItemType) => {
    setReplyTo({
      id: msg.id,
      sender_id: msg.sender_id,
      sender_name: msg.sender_name,
      content: msg.content,
      deleted_at: msg.deleted_at,
    });
  }, []);

  if (notFoundOrForbidden) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center bg-canvas">
        <div className="w-12 h-12 rounded-full bg-surface-subtle flex items-center justify-center mb-4">
          <Lock className="w-5 h-5 text-ink-secondary" strokeWidth={1.5} />
        </div>
        <h3 className="text-[16px] font-semibold text-ink-primary">
          Conversation unavailable
        </h3>
        <p className="text-[14px] text-ink-secondary mt-1 max-w-xs">
          This conversation does not exist or you don&apos;t have access to it.
        </p>
        {onBack ? (
          <Button type="button" variant="primary" onClick={onBack} className="mt-5">
            Back to Messages
          </Button>
        ) : null}
      </div>
    );
  }

  const display = conversation
    ? getConversationDisplay(conversation, currentUserId)
    : null;
  const isOtherOnline = display?.otherUserId
    ? onlineUserIds.has(display.otherUserId)
    : false;

  const typingText =
    typingUsers.length === 1
      ? `${typingUsers[0].username.split(" ")[0]} is typing…`
      : typingUsers.length === 2
      ? `${typingUsers[0].username.split(" ")[0]} and ${typingUsers[1].username.split(" ")[0]} are typing…`
      : typingUsers.length > 2
      ? `${typingUsers.length} people are typing…`
      : null;

  const subtitle = typingText
    ? typingText
    : conversation?.is_group
    ? `${display?.memberCount ?? 0} members`
    : isOtherOnline
    ? "Active now"
    : "Offline";

  const typingLeadParticipant =
    typingUsers.length > 0
      ? conversation?.participants.find(
          (p) => p.user_id === typingUsers[0].userId
        )
      : null;

  return (
    <section
      aria-label={display ? `Chat with ${display.title}` : "Chat screen"}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="flex flex-col h-full bg-canvas relative min-w-0"
    >
      {/* Glassmorphic Header */}
      <Header
        title={display?.title ?? "Conversation"}
        subtitle={subtitle}
        subtitleAccent={Boolean(typingText)}
        avatarSrc={display?.avatar}
        isOnline={isOtherOnline}
        isGroup={Boolean(conversation?.is_group)}
        showBack={Boolean(onBack)}
        onBack={onBack}
        onTitleClick={conversation ? () => setInfoSheetOpen(true) : undefined}
        isLoading={isLoading || !display}
        actions={
          conversation ? (
            <>
              {onStartCall ? (
                <>
                  <button
                    type="button"
                    onClick={() => onStartCall("voice")}
                    aria-label="Start voice call"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
                  >
                    <Phone className="w-[18px] h-[18px]" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartCall("video")}
                    aria-label="Start video call"
                    className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
                  >
                    <Video className="w-[18px] h-[18px]" strokeWidth={1.5} />
                  </button>
                </>
              ) : null}

              {onToggleMute ? (
                <button
                  type="button"
                  onClick={() =>
                    onToggleMute(conversation.id, !conversation.is_muted)
                  }
                  aria-label={
                    conversation.is_muted
                      ? "Unmute notifications"
                      : "Mute notifications"
                  }
                  title={conversation.is_muted ? "Unmute" : "Mute"}
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60",
                    conversation.is_muted
                      ? "text-brand-text bg-brand-soft"
                      : "text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle"
                  )}
                >
                  {conversation.is_muted ? (
                    <BellOff className="w-[18px] h-[18px]" strokeWidth={1.5} />
                  ) : (
                    <Bell className="w-[18px] h-[18px]" strokeWidth={1.5} />
                  )}
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => setInfoSheetOpen(true)}
                aria-label="Conversation info"
                className="flex h-10 w-10 items-center justify-center rounded-full text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
              >
                <Info className="w-[18px] h-[18px]" strokeWidth={1.5} />
              </button>
            </>
          ) : null
        }
      />

      {/* Scrollable Message Stream */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        className="flex-1 overflow-y-auto calm-scroll py-4"
      >
        <div
          ref={messageListInnerRef}
          className="max-w-3xl mx-auto min-h-full flex flex-col"
        >
          {isLoadingOlder ? (
            <div className="flex justify-center py-3">
              <Loader2
                className="w-4 h-4 animate-spin text-ink-tertiary"
                strokeWidth={1.5}
              />
            </div>
          ) : null}

          {!hasMore && messages.length > 0 && !isLoading ? (
            <p className="text-center text-[12px] text-ink-tertiary pt-2 pb-4">
              Beginning of conversation
            </p>
          ) : null}

          {isLoading ? (
            <ChatThreadSkeleton />
          ) : messages.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <EmptyState
                variant="no-messages"
                title={`Say hello to ${display?.title ?? "your contact"}`}
                description="Send a message, photo, file, or voice note to start the thread."
                actionLabel="Send a wave 👋"
                onAction={() =>
                  onSend({
                    content: "Hey! 👋",
                    replyTo: null,
                    attachments: [],
                  })
                }
              />
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-end pb-2">
              {messages.map((msg, idx) => {
                const prev = idx > 0 ? messages[idx - 1] : undefined;
                const next =
                  idx < messages.length - 1 ? messages[idx + 1] : undefined;
                const showDateDivider = isDifferentDay(
                  prev?.created_at,
                  msg.created_at
                );
                const groupedWithPrev = shouldGroupMessages(prev, msg);
                const groupedWithNext = next
                  ? shouldGroupMessages(msg, next)
                  : false;

                const stableKey = msg.client_id ?? msg.id;
                const isNewlyAdded =
                  prevMessageCountRef.current > 0 &&
                  !seenMessageIdsRef.current.has(stableKey);
                if (isNewlyAdded) {
                  seenMessageIdsRef.current.add(stableKey);
                }

                return (
                  <div key={stableKey}>
                    {showDateDivider ? (
                      <div className="flex items-center justify-center my-5">
                        <span className="px-3 py-1 rounded-full text-[12px] leading-[16px] text-ink-secondary bg-surface-subtle">
                          {formatDateSeparator(msg.created_at)}
                        </span>
                      </div>
                    ) : null}

                    <MessageBubble
                      message={msg}
                      isOwn={msg.sender_id === currentUserId}
                      isFirstInGroup={!groupedWithPrev}
                      isLastInGroup={!groupedWithNext}
                      isGroupChat={Boolean(conversation?.is_group)}
                      currentUserId={currentUserId}
                      deliveryStatus={getDeliveryStatus(msg)}
                      animateEntrance={isNewlyAdded}
                      onReply={handleReply}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      onToggleReaction={onToggleReaction}
                      onRetry={onRetry}
                      onDismissFailed={onDismissFailed}
                      onOpenMobileActions={setMobileSheetMessage}
                    />
                  </div>
                );
              })}

              {/* Inline animated typing bubble */}
              {typingText ? (
                <TypingIndicator
                  label={typingText}
                  senderName={
                    typingLeadParticipant?.username ??
                    typingUsers[0]?.username ??
                    display?.title
                  }
                  senderAvatar={
                    typingLeadParticipant?.profile_picture ??
                    (!conversation?.is_group ? display?.avatar : null)
                  }
                />
              ) : null}
            </div>
          )}

          <div ref={bottomAnchorRef} className="h-1" />
        </div>
      </div>

      {/* Floating glass Scroll-to-Latest pill */}
      {showScrollBottom ? (
        <button
          type="button"
          onClick={scrollToBottom}
          aria-label="Scroll to latest messages"
          className="absolute bottom-24 right-5 z-20 flex h-11 w-11 items-center justify-center rounded-full glass-panel border border-hairline shadow-float text-ink-primary hover:bg-surface-subtle active:scale-95 transition-all cursor-pointer animate-fade-fast"
        >
          <ArrowDown className="w-5 h-5" strokeWidth={1.5} />
        </button>
      ) : null}

      {/* Glassmorphic Composer */}
      <Composer
        conversationId={conversationId}
        replyTo={replyTo}
        onCancelReply={() => setReplyTo(null)}
        onSend={onSend}
        onSendVoiceNote={onSendVoiceNote}
        onTyping={onTyping}
        uploadMode={uploadMode}
        disabled={isLoading || notFoundOrForbidden}
      />

      {/* Mobile Message Actions BottomSheet */}
      <BottomSheet
        open={Boolean(mobileSheetMessage)}
        onClose={() => setMobileSheetMessage(null)}
        title="Message"
      >
        {mobileSheetMessage ? (
          <div className="space-y-4">
            {/* Quick Emoji Reaction Bar */}
            <div className="flex items-center justify-between gap-1 px-2 py-2 rounded-[16px] bg-surface-subtle">
              {QUICK_EMOJIS.slice(0, 6).map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    onToggleReaction(mobileSheetMessage.id, emoji);
                    setMobileSheetMessage(null);
                  }}
                  aria-label={`React with ${emoji}`}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-[22px] hover:bg-surface-hover active:scale-95 transition-transform"
                >
                  {emoji}
                </button>
              ))}
            </div>

            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  handleReply(mobileSheetMessage);
                  setMobileSheetMessage(null);
                }}
                className="w-full flex items-center gap-3 px-3 h-12 rounded-[12px] text-[15px] text-ink-primary hover:bg-surface-subtle transition-colors"
              >
                <Reply className="w-4 h-4 text-ink-secondary" strokeWidth={1.5} />
                Reply
              </button>

              {mobileSheetMessage.content ? (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(
                      mobileSheetMessage.content ?? ""
                    );
                    toast.success("Copied to clipboard");
                    setMobileSheetMessage(null);
                  }}
                  className="w-full flex items-center gap-3 px-3 h-12 rounded-[12px] text-[15px] text-ink-primary hover:bg-surface-subtle transition-colors"
                >
                  <Copy className="w-4 h-4 text-ink-secondary" strokeWidth={1.5} />
                  Copy text
                </button>
              ) : null}

              {mobileSheetMessage.sender_id === currentUserId ? (
                <button
                  type="button"
                  onClick={() => {
                    onDelete(mobileSheetMessage.id);
                    setMobileSheetMessage(null);
                  }}
                  className="w-full flex items-center gap-3 px-3 h-12 rounded-[12px] text-[15px] text-danger hover:bg-danger-soft transition-colors"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                  Delete message
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </BottomSheet>

      {/* Conversation Details BottomSheet */}
      <BottomSheet
        open={infoSheetOpen && Boolean(conversation) && Boolean(display)}
        onClose={() => setInfoSheetOpen(false)}
        title="Details"
      >
        {conversation && display ? (
          <div className="space-y-5">
            <div className="flex flex-col items-center text-center pt-1">
              <Avatar
                src={display.avatar}
                name={display.title}
                size="xl"
                isOnline={isOtherOnline}
                showPresence={!conversation.is_group}
                isGroup={conversation.is_group}
              />
              <h3 className="text-[20px] leading-[26px] font-semibold text-ink-primary mt-3">
                {display.title}
              </h3>
              <p className="text-[14px] text-ink-secondary mt-0.5">{subtitle}</p>
            </div>

            {conversation.is_group ? (
              <div className="space-y-2">
                <p className="text-[12px] font-semibold text-ink-tertiary px-1">
                  Members ({conversation.participants.length})
                </p>
                <div className="rounded-[12px] border border-hairline divide-y divide-hairline overflow-hidden">
                  {conversation.participants.map((member) => (
                    <div
                      key={member.user_id}
                      className="flex items-center gap-3 px-3 py-2.5 bg-surface"
                    >
                      <Avatar
                        src={member.profile_picture}
                        name={member.username}
                        size="sm"
                        isOnline={onlineUserIds.has(member.user_id)}
                        showPresence
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-semibold text-ink-primary truncate">
                          {member.username}
                          {member.user_id === currentUserId ? " (You)" : ""}
                        </p>
                        <p className="text-[12px] text-ink-secondary truncate">
                          {member.user_link ? `@${member.user_link}` : ""}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="rounded-[12px] border border-hairline divide-y divide-hairline overflow-hidden">
              {onTogglePin ? (
                <button
                  type="button"
                  onClick={() => {
                    onTogglePin(conversation.id, !conversation.is_pinned);
                    setInfoSheetOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 h-12 text-[14px] text-ink-primary hover:bg-surface-subtle transition-colors"
                >
                  <Pin className="w-4 h-4 text-ink-secondary" strokeWidth={1.5} />
                  {conversation.is_pinned ? "Unpin conversation" : "Pin conversation"}
                </button>
              ) : null}

              {onToggleMute ? (
                <button
                  type="button"
                  onClick={() => {
                    onToggleMute(conversation.id, !conversation.is_muted);
                    setInfoSheetOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 h-12 text-[14px] text-ink-primary hover:bg-surface-subtle transition-colors"
                >
                  {conversation.is_muted ? (
                    <Bell className="w-4 h-4 text-ink-secondary" strokeWidth={1.5} />
                  ) : (
                    <BellOff className="w-4 h-4 text-ink-secondary" strokeWidth={1.5} />
                  )}
                  {conversation.is_muted ? "Unmute notifications" : "Mute notifications"}
                </button>
              ) : null}

              {onToggleArchive ? (
                <button
                  type="button"
                  onClick={() => {
                    onToggleArchive(conversation.id, !conversation.is_archived);
                    setInfoSheetOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 h-12 text-[14px] text-ink-primary hover:bg-surface-subtle transition-colors"
                >
                  <Archive className="w-4 h-4 text-ink-secondary" strokeWidth={1.5} />
                  {conversation.is_archived ? "Unarchive chat" : "Archive chat"}
                </button>
              ) : null}

              {onDeleteConversation ? (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteConversation(conversation.id);
                    setInfoSheetOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 h-12 text-[14px] text-danger hover:bg-danger-soft transition-colors"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                  Delete conversation
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </BottomSheet>
    </section>
  );
}
