"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { ConversationSummary } from "@/lib/messenger/types";
import { getConversationDisplay } from "@/lib/messenger/format";
import { useUnread } from "@/context/unread-context";

interface UseConversationsOptions {
  currentUserId: string | null;
  activeConversationId: string | null;
}

export function useConversations({
  currentUserId,
  activeConversationId,
}: UseConversationsOptions) {
  const router = useRouter();
  const { setTotalUnread } = useUnread();

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  const conversationsRef = useRef<ConversationSummary[]>([]);
  conversationsRef.current = conversations;

  // Debounce search input (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchConversations = useCallback(
    async (silent = false) => {
      if (!currentUserId) return;
      if (!silent) setIsLoading(true);
      try {
        const params = new URLSearchParams();
        if (debouncedSearch) params.set("q", debouncedSearch);
        params.set("archived", String(showArchived));

        const res = await fetch(`/api/conversations?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) return;

        const data = (await res.json()) as {
          conversations: ConversationSummary[];
        };
        const list = data.conversations ?? [];
        setConversations(list);

        if (!showArchived && !debouncedSearch) {
          const total = list.reduce(
            (sum, c) => sum + (c.is_muted ? 0 : Number(c.unread_count || 0)),
            0
          );
          setTotalUnread(total);
        }
      } catch {
        // Network error handled by connection banner
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [currentUserId, debouncedSearch, showArchived, setTotalUnread]
  );

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Handle incoming realtime message for toast notification
  const handleIncomingInboxMessage = useCallback(
    (row: {
      id: string;
      conversation_id: string;
      sender_id: string;
      content: string | null;
      created_at: string;
    }) => {
      if (!currentUserId) return;
      if (row.sender_id === currentUserId) return;
      if (row.conversation_id === activeConversationId) return;

      const conv = conversationsRef.current.find(
        (c) => c.id === row.conversation_id
      );
      if (conv?.is_muted) return;

      const sender = conv?.participants.find(
        (p) => p.user_id === row.sender_id
      );
      const display = conv
        ? getConversationDisplay(conv, currentUserId)
        : null;
      const title = conv?.is_group
        ? `${sender?.username ?? "Someone"} in ${display?.title ?? "Group"}`
        : sender?.username ?? display?.title ?? "New message";

      const preview = row.content?.trim()
        ? row.content.slice(0, 80)
        : "Sent an attachment";

      toast(title, {
        description: preview,
        action: {
          label: "View",
          onClick: () => router.push(`/messages/${row.conversation_id}`),
        },
      });
    },
    [currentUserId, activeConversationId, router]
  );

  const updatePreference = useCallback(
    async (
      conversationId: string,
      patch: Partial<Pick<ConversationSummary, "is_muted" | "is_pinned" | "is_archived">>
    ) => {
      const previous = conversationsRef.current;

      // Optimistic update
      setConversations((prev) => {
        const updated = prev
          .map((c) => (c.id === conversationId ? { ...c, ...patch } : c))
          .filter((c) =>
            patch.is_archived !== undefined
              ? c.is_archived === showArchived
              : true
          );
        return updated.sort((a, b) => {
          if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
          const timeA = a.last_message_at || a.created_at;
          const timeB = b.last_message_at || b.created_at;
          return timeB.localeCompare(timeA);
        });
      });

      try {
        const res = await fetch(`/api/conversations/${conversationId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        if (!res.ok) {
          throw new Error("Failed to update conversation");
        }
        fetchConversations(true);
      } catch {
        setConversations(previous);
        toast.error("Failed to update conversation");
      }
    },
    [showArchived, fetchConversations]
  );

  const clearLocalUnread = useCallback(
    (conversationId: string) => {
      setConversations((prev) => {
        const next = prev.map((c) =>
          c.id === conversationId ? { ...c, unread_count: 0 } : c
        );
        if (!showArchived && !debouncedSearch) {
          const total = next.reduce(
            (sum, c) => sum + (c.is_muted ? 0 : Number(c.unread_count || 0)),
            0
          );
          setTotalUnread(total);
        }
        return next;
      });
    },
    [showArchived, debouncedSearch, setTotalUnread]
  );

  return {
    conversations,
    isLoading,
    searchQuery,
    setSearchQuery,
    showArchived,
    setShowArchived,
    refreshConversations: fetchConversations,
    handleIncomingInboxMessage,
    updatePreference,
    clearLocalUnread,
  };
}
