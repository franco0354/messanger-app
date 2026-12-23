"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { MessageReaction, TypingUser } from "@/lib/messenger/types";

interface UseConversationChannelOptions {
  conversationId: string | null;
  currentUserId: string | null;
  currentUsername: string;
  onMessageInsert: (row: {
    id: string;
    conversation_id: string;
    sender_id: string;
    content: string | null;
    reply_to_id: string | null;
    edited_at: string | null;
    deleted_at: string | null;
    created_at: string;
  }) => void;
  onMessageUpdate: (row: {
    id: string;
    content: string | null;
    edited_at: string | null;
    deleted_at: string | null;
  }) => void;
  onReactionInsert: (reaction: MessageReaction) => void;
  onReactionDelete: (reactionId: string) => void;
  onParticipantReadUpdate: (userId: string, lastReadAt: string | null) => void;
}

const TYPING_THROTTLE_MS = 1500;
const TYPING_EXPIRY_MS = 3500;

export function useConversationChannel({
  conversationId,
  currentUserId,
  currentUsername,
  onMessageInsert,
  onMessageUpdate,
  onReactionInsert,
  onReactionDelete,
  onParticipantReadUpdate,
}: UseConversationChannelOptions) {
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const lastTypingSentRef = useRef<number>(0);

  const callbacksRef = useRef({
    onMessageInsert,
    onMessageUpdate,
    onReactionInsert,
    onReactionDelete,
    onParticipantReadUpdate,
  });

  useEffect(() => {
    callbacksRef.current = {
      onMessageInsert,
      onMessageUpdate,
      onReactionInsert,
      onReactionDelete,
      onParticipantReadUpdate,
    };
  }, [
    onMessageInsert,
    onMessageUpdate,
    onReactionInsert,
    onReactionDelete,
    onParticipantReadUpdate,
  ]);

  // Periodically prune stale typing indicators
  useEffect(() => {
    if (typingUsers.length === 0) return;
    const timer = setInterval(() => {
      const now = Date.now();
      setTypingUsers((prev) =>
        prev.filter((u) => now - u.updatedAt < TYPING_EXPIRY_MS)
      );
    }, 1000);
    return () => clearInterval(timer);
  }, [typingUsers.length]);

  useEffect(() => {
    setTypingUsers([]);
    if (!conversationId || !currentUserId) return;

    const channel = supabase
      .channel(`conversation:${conversationId}`, {
        config: {
          broadcast: { self: false },
        },
      })
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const row = payload.new as {
            id: string;
            conversation_id: string;
            sender_id: string;
            content: string | null;
            reply_to_id: string | null;
            edited_at: string | null;
            deleted_at: string | null;
            created_at: string;
          };
          // Clear typing indicator for sender immediately upon receiving message
          setTypingUsers((prev) =>
            prev.filter((u) => u.userId !== row.sender_id)
          );
          callbacksRef.current.onMessageInsert(row);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const row = payload.new as {
            id: string;
            content: string | null;
            edited_at: string | null;
            deleted_at: string | null;
          };
          callbacksRef.current.onMessageUpdate(row);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "message_reactions",
        },
        (payload) => {
          callbacksRef.current.onReactionInsert(payload.new as MessageReaction);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "message_reactions",
        },
        (payload) => {
          const oldId = (payload.old as { id?: string })?.id;
          if (oldId) {
            callbacksRef.current.onReactionDelete(oldId);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "conversation_participants",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const row = payload.new as {
            user_id: string;
            last_read_at: string | null;
          };
          callbacksRef.current.onParticipantReadUpdate(
            row.user_id,
            row.last_read_at
          );
        }
      )
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        const data = payload as {
          userId?: string;
          username?: string;
          isTyping?: boolean;
        };
        if (!data?.userId || data.userId === currentUserId) return;

        setTypingUsers((prev) => {
          if (data.isTyping === false) {
            return prev.filter((u) => u.userId !== data.userId);
          }
          const others = prev.filter((u) => u.userId !== data.userId);
          return [
            ...others,
            {
              userId: data.userId!,
              username: data.username || "Someone",
              updatedAt: Date.now(),
            },
          ];
        });
      })
      .subscribe();

    channelRef.current = channel;

    return () => {
      channelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [conversationId, currentUserId]);

  const sendTyping = useCallback(
    (isTyping: boolean) => {
      if (!channelRef.current || !currentUserId) return;
      const now = Date.now();
      if (isTyping && now - lastTypingSentRef.current < TYPING_THROTTLE_MS) {
        return;
      }
      lastTypingSentRef.current = isTyping ? now : 0;
      channelRef.current.send({
        type: "broadcast",
        event: "typing",
        payload: {
          userId: currentUserId,
          username: currentUsername,
          isTyping,
        },
      });
    },
    [currentUserId, currentUsername]
  );

  return {
    typingUsers,
    sendTyping,
  };
}
