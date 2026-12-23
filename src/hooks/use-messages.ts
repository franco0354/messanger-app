"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type {
  ConversationSummary,
  MessageItem,
  MessageReaction,
  ReplyPreview,
  UploadedAttachmentPayload,
} from "@/lib/messenger/types";

interface UseMessagesOptions {
  conversationId: string | null;
  currentUserId: string | null;
  currentUsername: string;
  currentUserAvatar: string | null;
  onMarkedRead?: (conversationId: string) => void;
}

export function useMessages({
  conversationId,
  currentUserId,
  currentUsername,
  currentUserAvatar,
  onMarkedRead,
}: UseMessagesOptions) {
  const [conversation, setConversation] = useState<ConversationSummary | null>(
    null
  );
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [notFoundOrForbidden, setNotFoundOrForbidden] = useState(false);

  const messagesRef = useRef<MessageItem[]>([]);
  messagesRef.current = messages;

  const markAsRead = useCallback(
    async (convId: string) => {
      try {
        const res = await fetch(`/api/conversations/${convId}/read`, {
          method: "POST",
        });
        if (res.ok) {
          onMarkedRead?.(convId);
        }
      } catch {
        // Ignore transient errors
      }
    },
    [onMarkedRead]
  );

  const loadInitial = useCallback(async () => {
    if (!conversationId || !currentUserId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setNotFoundOrForbidden(false);
    try {
      const [convRes, msgRes] = await Promise.all([
        fetch(`/api/conversations/${conversationId}`, { cache: "no-store" }),
        fetch(`/api/conversations/${conversationId}/messages?limit=30`, {
          cache: "no-store",
        }),
      ]);

      if (convRes.status === 403 || convRes.status === 404) {
        setNotFoundOrForbidden(true);
        setConversation(null);
        setMessages([]);
        return;
      }

      if (convRes.ok) {
        const convJson = (await convRes.json()) as {
          conversation: ConversationSummary;
        };
        setConversation(convJson.conversation);
      }

      if (msgRes.ok) {
        const msgJson = (await msgRes.json()) as {
          messages: MessageItem[];
          nextCursor: string | null;
          hasMore: boolean;
        };
        setMessages(msgJson.messages ?? []);
        setNextCursor(msgJson.nextCursor);
        setHasMore(Boolean(msgJson.hasMore));
      }

      markAsRead(conversationId);
    } catch {
      toast.error("Failed to load conversation");
    } finally {
      setIsLoading(false);
    }
  }, [conversationId, currentUserId, markAsRead]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  // Cursor-based upward pagination
  const loadOlder = useCallback(async (): Promise<number> => {
    if (!conversationId || !hasMore || !nextCursor || isLoadingOlder) return 0;

    setIsLoadingOlder(true);
    try {
      const params = new URLSearchParams({
        cursor: nextCursor,
        limit: "30",
      });
      const res = await fetch(
        `/api/conversations/${conversationId}/messages?${params.toString()}`,
        { cache: "no-store" }
      );
      if (!res.ok) return 0;

      const data = (await res.json()) as {
        messages: MessageItem[];
        nextCursor: string | null;
        hasMore: boolean;
      };

      const older = data.messages ?? [];
      setNextCursor(data.nextCursor);
      setHasMore(Boolean(data.hasMore));

      setMessages((prev) => {
        const existingIds = new Set(prev.map((m) => m.id));
        const uniqueOlder = older.filter((m) => !existingIds.has(m.id));
        return [...uniqueOlder, ...prev];
      });

      return older.length;
    } catch {
      toast.error("Failed to load older messages");
      return 0;
    } finally {
      setIsLoadingOlder(false);
    }
  }, [conversationId, hasMore, nextCursor, isLoadingOlder]);

  // Optimistic message send with rollback & Retry support
  const sendMessage = useCallback(
    async (payload: {
      content: string | null;
      replyTo?: ReplyPreview | null;
      attachments?: UploadedAttachmentPayload[];
      retryClientId?: string;
    }) => {
      if (!conversationId || !currentUserId) return;

      const clientId =
        payload.retryClientId ??
        `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      const optimistic: MessageItem = {
        id: clientId,
        client_id: clientId,
        conversation_id: conversationId,
        sender_id: currentUserId,
        sender_name: currentUsername,
        sender_avatar: currentUserAvatar,
        content: payload.content,
        reply_to_id: payload.replyTo?.id ?? null,
        reply_to: payload.replyTo ?? null,
        edited_at: null,
        deleted_at: null,
        created_at: new Date().toISOString(),
        attachments: (payload.attachments ?? []).map((att, idx) => ({
          id: `${clientId}-att-${idx}`,
          message_id: clientId,
          ...att,
        })),
        reactions: [],
        status: "sending",
      };

      setMessages((prev) => {
        if (payload.retryClientId) {
          return prev.map((m) =>
            m.client_id === clientId || m.id === clientId ? optimistic : m
          );
        }
        return [...prev, optimistic];
      });

      try {
        const res = await fetch(
          `/api/conversations/${conversationId}/messages`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              content: payload.content,
              reply_to_id: payload.replyTo?.id ?? null,
              attachments: payload.attachments ?? [],
            }),
          }
        );

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || "Failed to send message");
        }

        const saved = data.message as MessageItem;
        setMessages((prev) => {
          // Deduplicate if Realtime INSERT arrived before HTTP response
          const alreadyHasReal = prev.some((m) => m.id === saved.id);
          if (alreadyHasReal) {
            return prev
              .filter((m) => m.id !== clientId && m.client_id !== clientId)
              .map((m) =>
                m.id === saved.id
                  ? { ...saved, status: "sent" }
                  : m
              );
          }
          return prev.map((m) =>
            m.id === clientId || m.client_id === clientId
              ? { ...saved, status: "sent" }
              : m
          );
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to send message";
        setMessages((prev) =>
          prev.map((m) =>
            m.id === clientId || m.client_id === clientId
              ? { ...m, status: "failed", error: message }
              : m
          )
        );
        toast.error(message);
      }
    },
    [conversationId, currentUserId, currentUsername, currentUserAvatar]
  );

  const retryMessage = useCallback(
    (failedMsg: MessageItem) => {
      sendMessage({
        content: failedMsg.content,
        replyTo: failedMsg.reply_to,
        attachments: failedMsg.attachments.map((a) => ({
          storage_path: a.storage_path,
          url: a.url,
          type: a.type,
          mime_type: a.mime_type,
          file_name: a.file_name,
          file_size: a.file_size,
        })),
        retryClientId: failedMsg.client_id ?? failedMsg.id,
      });
    },
    [sendMessage]
  );

  const dismissFailedMessage = useCallback((clientId: string) => {
    setMessages((prev) =>
      prev.filter((m) => m.id !== clientId && m.client_id !== clientId)
    );
  }, []);

  const editMessage = useCallback(
    async (messageId: string, newContent: string) => {
      const trimmed = newContent.trim();
      if (!trimmed) return;

      const previous = messagesRef.current;
      const now = new Date().toISOString();
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, content: trimmed, edited_at: now } : m
        )
      );

      try {
        const res = await fetch(`/api/messages/${messageId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: trimmed }),
        });
        if (!res.ok) {
          throw new Error("Failed to edit message");
        }
      } catch {
        setMessages(previous);
        toast.error("Failed to edit message");
      }
    },
    []
  );

  const deleteMessage = useCallback(async (messageId: string) => {
    const previous = messagesRef.current;
    const now = new Date().toISOString();
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? { ...m, content: null, deleted_at: now, attachments: [] }
          : m
      )
    );

    try {
      const res = await fetch(`/api/messages/${messageId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        throw new Error("Failed to delete message");
      }
    } catch {
      setMessages(previous);
      toast.error("Failed to delete message");
    }
  }, []);

  const toggleReaction = useCallback(
    async (messageId: string, emoji: string) => {
      if (!currentUserId) return;
      const previous = messagesRef.current;

      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== messageId) return m;
          const existing = m.reactions.find(
            (r) => r.user_id === currentUserId && r.emoji === emoji
          );
          if (existing) {
            return {
              ...m,
              reactions: m.reactions.filter((r) => r.id !== existing.id),
            };
          }
          const tempReaction: MessageReaction = {
            id: `temp-rx-${Date.now()}`,
            message_id: messageId,
            user_id: currentUserId,
            emoji,
            created_at: new Date().toISOString(),
          };
          return { ...m, reactions: [...m.reactions, tempReaction] };
        })
      );

      try {
        const res = await fetch(`/api/messages/${messageId}/reactions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ emoji }),
        });
        if (!res.ok) throw new Error("Failed to toggle reaction");
        const data = await res.json();
        if (data.action === "added" && data.reaction) {
          setMessages((prev) =>
            prev.map((m) => {
              if (m.id !== messageId) return m;
              const withoutTemp = m.reactions.filter(
                (r) => !r.id.startsWith("temp-rx-") && r.id !== data.reaction.id
              );
              return { ...m, reactions: [...withoutTemp, data.reaction] };
            })
          );
        }
      } catch {
        setMessages(previous);
        toast.error("Failed to update reaction");
      }
    },
    [currentUserId]
  );

  // Realtime event handlers
  const handleRealtimeInsert = useCallback(
    async (row: {
      id: string;
      conversation_id: string;
      sender_id: string;
      content: string | null;
      reply_to_id: string | null;
      edited_at: string | null;
      deleted_at: string | null;
      created_at: string;
    }) => {
      if (row.sender_id === currentUserId) {
        // Optimistic send handles our own messages; only fetch if sent from another tab
        const alreadyPresent = messagesRef.current.some(
          (m) => m.id === row.id || m.status === "sending"
        );
        if (alreadyPresent) return;
      }

      // Fetch latest small slice so attachments & reply preview are fully hydrated with signed URLs
      try {
        const res = await fetch(
          `/api/conversations/${row.conversation_id}/messages?limit=5`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = (await res.json()) as { messages: MessageItem[] };
          const incoming = data.messages.find((m) => m.id === row.id);
          if (incoming) {
            setMessages((prev) =>
              prev.some((m) => m.id === incoming.id)
                ? prev
                : [...prev, { ...incoming, status: "delivered" }]
            );
            if (row.sender_id !== currentUserId) {
              markAsRead(row.conversation_id);
            }
            return;
          }
        }
      } catch {
        // Fallback below
      }

      const senderProfile = conversation?.participants.find(
        (p) => p.user_id === row.sender_id
      );

      setMessages((prev) => {
        if (prev.some((m) => m.id === row.id)) return prev;
        return [
          ...prev,
          {
            id: row.id,
            conversation_id: row.conversation_id,
            sender_id: row.sender_id,
            sender_name: senderProfile?.username ?? "Unknown",
            sender_avatar: senderProfile?.profile_picture ?? null,
            content: row.deleted_at ? null : row.content,
            reply_to_id: row.reply_to_id,
            reply_to: null,
            edited_at: row.edited_at,
            deleted_at: row.deleted_at,
            created_at: row.created_at,
            attachments: [],
            reactions: [],
            status: "delivered",
          },
        ];
      });

      if (row.sender_id !== currentUserId) {
        markAsRead(row.conversation_id);
      }
    },
    [currentUserId, conversation, markAsRead]
  );

  const handleRealtimeUpdate = useCallback(
    (row: {
      id: string;
      content: string | null;
      edited_at: string | null;
      deleted_at: string | null;
    }) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === row.id
            ? {
                ...m,
                content: row.deleted_at ? null : row.content,
                edited_at: row.edited_at,
                deleted_at: row.deleted_at,
                attachments: row.deleted_at ? [] : m.attachments,
              }
            : m
        )
      );
    },
    []
  );

  const handleRealtimeReactionInsert = useCallback(
    (reaction: MessageReaction) => {
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== reaction.message_id) return m;
          if (m.reactions.some((r) => r.id === reaction.id)) return m;
          const cleaned = m.reactions.filter(
            (r) =>
              !(
                r.id.startsWith("temp-rx-") &&
                r.user_id === reaction.user_id &&
                r.emoji === reaction.emoji
              )
          );
          return { ...m, reactions: [...cleaned, reaction] };
        })
      );
    },
    []
  );

  const handleRealtimeReactionDelete = useCallback((reactionId: string) => {
    setMessages((prev) =>
      prev.map((m) => ({
        ...m,
        reactions: m.reactions.filter((r) => r.id !== reactionId),
      }))
    );
  }, []);

  const handleParticipantReadUpdate = useCallback(
    (userId: string, lastReadAt: string | null) => {
      setConversation((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          participants: prev.participants.map((p) =>
            p.user_id === userId ? { ...p, last_read_at: lastReadAt } : p
          ),
        };
      });
    },
    []
  );

  return {
    conversation,
    messages,
    isLoading,
    isLoadingOlder,
    hasMore,
    notFoundOrForbidden,
    reloadMessages: loadInitial,
    loadOlder,
    sendMessage,
    retryMessage,
    dismissFailedMessage,
    editMessage,
    deleteMessage,
    toggleReaction,
    handleRealtimeInsert,
    handleRealtimeUpdate,
    handleRealtimeReactionInsert,
    handleRealtimeReactionDelete,
    handleParticipantReadUpdate,
  };
}
