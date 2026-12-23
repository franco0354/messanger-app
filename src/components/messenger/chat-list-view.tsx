"use client";

import {
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type TouchEvent,
} from "react";
import {
  Archive,
  Monitor,
  Moon,
  RefreshCw,
  Search,
  SquarePen,
  Sun,
} from "lucide-react";
import type { ConversationSummary } from "@/lib/messenger/types";
import { useTheme } from "@/context/theme-context";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ChatListItem } from "./chat-list-item";
import { ChatListSkeleton } from "./skeletons";
import { EmptyState } from "./empty-state";
import { triggerHaptic } from "@/lib/messenger/haptics";
import { cn } from "@/lib/utils";

const PULL_THRESHOLD = 64;

export interface ChatListViewProps {
  conversations: ConversationSummary[];
  currentUserId: string;
  activeConversationId: string | null;
  onlineUserIds: Set<string>;
  typingMap?: Record<string, string>;
  isLoading: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  showArchived: boolean;
  onToggleArchived: (archived: boolean) => void;
  getHref?: (conversationId: string) => string;
  onSelectConversation?: (conversationId: string) => void;
  onUpdatePreference: (
    conversationId: string,
    patch: Partial<
      Pick<ConversationSummary, "is_muted" | "is_pinned" | "is_archived">
    >
  ) => void;
  onDeleteConversation?: (conversationId: string) => void;
  onNewChat: () => void;
  onRefresh?: () => Promise<void> | void;
  headerRightSlot?: ReactNode;
}

/**
 * Minimalist Chat List Screen:
 * - Large 28px title + restrained top controls (Archive, Theme, Profile)
 * - Pill search bar
 * - Dedicated Pinned section separated by subtle hairline
 * - Pull-to-refresh + Skeleton loader + Friendly Empty State
 * - Swipe actions (Mute, Archive, Delete) on every row
 * - Floating circular "New Chat" button (FAB)
 */
export function ChatListView({
  conversations,
  currentUserId,
  activeConversationId,
  onlineUserIds,
  typingMap,
  isLoading,
  searchQuery,
  onSearchChange,
  showArchived,
  onToggleArchived,
  getHref,
  onSelectConversation,
  onUpdatePreference,
  onDeleteConversation,
  onNewChat,
  onRefresh,
  headerRightSlot,
}: ChatListViewProps) {
  const { preference, cycleTheme } = useTheme();
  const scrollRef = useRef<HTMLDivElement>(null);
  const pullStartYRef = useRef<number | null>(null);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { pinned, regular } = useMemo(() => {
    const pinnedList: ConversationSummary[] = [];
    const regularList: ConversationSummary[] = [];
    for (const conv of conversations) {
      if (conv.is_pinned && !showArchived) {
        pinnedList.push(conv);
      } else {
        regularList.push(conv);
      }
    }
    return { pinned: pinnedList, regular: regularList };
  }, [conversations, showArchived]);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el || el.scrollTop > 0 || !onRefresh || isRefreshing) return;
    pullStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    if (pullStartYRef.current === null) return;
    const currentY = e.touches[0]?.clientY ?? pullStartYRef.current;
    const rawDelta = currentY - pullStartYRef.current;
    if (rawDelta > 0) {
      // Dampened rubber-band pull
      setPullDistance(Math.min(88, Math.round(rawDelta * 0.45)));
    } else {
      setPullDistance(0);
    }
  };

  const handleTouchEnd = async () => {
    if (pullStartYRef.current === null) return;
    pullStartYRef.current = null;

    if (pullDistance >= PULL_THRESHOLD && onRefresh) {
      triggerHaptic(10);
      setIsRefreshing(true);
      setPullDistance(44);
      try {
        await onRefresh();
      } finally {
        setTimeout(() => {
          setIsRefreshing(false);
          setPullDistance(0);
        }, 320);
      }
    } else {
      setPullDistance(0);
    }
  };

  const themeLabel =
    preference === "system"
      ? "Theme: System (click for Light)"
      : preference === "light"
      ? "Theme: Light (click for Dark)"
      : "Theme: Dark (click for System)";

  const renderItem = (conv: ConversationSummary) => {
    const other = conv.is_group
      ? null
      : conv.participants.find((p) => p.user_id !== currentUserId);
    const isOnline = other ? onlineUserIds.has(other.user_id) : false;

    return (
      <ChatListItem
        key={conv.id}
        conversation={conv}
        currentUserId={currentUserId}
        isActive={conv.id === activeConversationId}
        isOnline={isOnline}
        typingPreview={typingMap?.[conv.id] ?? null}
        href={getHref ? getHref(conv.id) : undefined}
        onSelect={onSelectConversation}
        onUpdatePreference={onUpdatePreference}
        onDelete={onDeleteConversation}
      />
    );
  };

  return (
    <aside
      aria-label="Conversations"
      className="relative flex flex-col h-full bg-surface border-r border-hairline select-none"
    >
      {/* Sticky Minimalist Header */}
      <div className="sticky top-0 z-10 glass-panel px-4 pt-5 pb-3 space-y-3 border-b border-hairline">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-[28px] leading-[34px] tracking-[-0.025em] font-semibold text-ink-primary">
            {showArchived ? "Archived" : "Messages"}
          </h1>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleArchived(!showArchived)}
              aria-label={
                showArchived ? "Show active messages" : "Show archived chats"
              }
              title={showArchived ? "Active messages" : "Archived"}
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60",
                showArchived
                  ? "bg-brand-soft text-brand-text"
                  : "text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle"
              )}
            >
              <Archive className="w-[18px] h-[18px]" strokeWidth={1.5} />
            </button>

            <button
              type="button"
              onClick={cycleTheme}
              aria-label={themeLabel}
              title={themeLabel}
              className="flex h-10 w-10 items-center justify-center rounded-full text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
            >
              {preference === "system" ? (
                <Monitor className="w-[18px] h-[18px]" strokeWidth={1.5} />
              ) : preference === "dark" ? (
                <Moon className="w-[18px] h-[18px]" strokeWidth={1.5} />
              ) : (
                <Sun className="w-[18px] h-[18px]" strokeWidth={1.5} />
              )}
            </button>

            {headerRightSlot}
          </div>
        </div>

        {/* Pill Search Bar */}
        <Input
          shape="pill"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          onClear={() => onSearchChange("")}
          placeholder="Search"
          aria-label="Search conversations"
          leadingIcon={<Search className="w-4 h-4" strokeWidth={1.5} />}
        />
      </div>

      {/* Pull-to-refresh spring indicator */}
      <div
        aria-hidden={pullDistance === 0 && !isRefreshing}
        style={{
          height: `${pullDistance}px`,
          transition:
            pullStartYRef.current !== null
              ? "none"
              : "height 220ms cubic-bezier(0.32, 0.72, 0, 1)",
        }}
        className="overflow-hidden flex items-center justify-center text-ink-tertiary shrink-0"
      >
        <div className="flex items-center gap-2 text-[12px]">
          <RefreshCw
            className={cn(
              "w-3.5 h-3.5",
              isRefreshing ? "animate-spin text-brand-text" : ""
            )}
            strokeWidth={1.5}
          />
          <span>
            {isRefreshing
              ? "Updating…"
              : pullDistance >= PULL_THRESHOLD
              ? "Release to refresh"
              : "Pull to refresh"}
          </span>
        </div>
      </div>

      {/* Conversation List */}
      <div
        ref={scrollRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="flex-1 overflow-y-auto calm-scroll py-2 pb-24"
      >
        {isLoading ? (
          <ChatListSkeleton />
        ) : conversations.length === 0 ? (
          searchQuery ? (
            <EmptyState
              variant="no-results"
              title="No matching chats"
              description="Try searching with another name or keyword."
              actionLabel="Clear search"
              onAction={() => onSearchChange("")}
            />
          ) : showArchived ? (
            <EmptyState
              variant="no-archived"
              title="No archived chats"
              description="Swipe left on any conversation to tuck it away here."
              actionLabel="Back to messages"
              onAction={() => onToggleArchived(false)}
            />
          ) : (
            <EmptyState
              variant="no-chats"
              title="Quiet in here"
              description="Start a calm 1-on-1 conversation or group chat whenever you're ready."
              actionLabel="New message"
              onAction={onNewChat}
            />
          )
        ) : (
          <div className="space-y-4">
            {/* Pinned Section */}
            {pinned.length > 0 ? (
              <section aria-label="Pinned conversations">
                <p className="px-5 pb-1.5 text-[12px] leading-[16px] font-semibold text-ink-tertiary">
                  Pinned
                </p>
                <div className="space-y-0.5">{pinned.map(renderItem)}</div>
              </section>
            ) : null}

            {/* Hairline divider between Pinned & Recent */}
            {pinned.length > 0 && regular.length > 0 ? (
              <div className="mx-5 border-t border-hairline" />
            ) : null}

            {/* Recent / All Conversations */}
            {regular.length > 0 ? (
              <section aria-label={pinned.length > 0 ? "All messages" : "Conversations"}>
                {pinned.length > 0 ? (
                  <p className="px-5 pb-1.5 text-[12px] leading-[16px] font-semibold text-ink-tertiary">
                    All messages
                  </p>
                ) : null}
                <div className="space-y-0.5">{regular.map(renderItem)}</div>
              </section>
            ) : null}
          </div>
        )}
      </div>

      {/* Floating "New Chat" Action Button (Thumb-friendly bottom-right) */}
      <div className="pointer-events-none absolute bottom-5 right-5 z-20">
        <Button
          type="button"
          variant="primary"
          size="fab"
          onClick={() => {
            triggerHaptic(8);
            onNewChat();
          }}
          aria-label="New chat"
          title="New chat"
          className="pointer-events-auto"
        >
          <SquarePen className="w-5 h-5" strokeWidth={1.5} />
        </Button>
      </div>
    </aside>
  );
}
