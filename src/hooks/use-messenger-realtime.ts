"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

export type ConnectionState = "connected" | "reconnecting" | "offline";

interface UseMessengerRealtimeOptions {
  userId: string | null;
  username?: string;
  onInboxMessageInsert?: (payload: {
    id: string;
    conversation_id: string;
    sender_id: string;
    content: string | null;
    created_at: string;
  }) => void;
  onInboxChange?: () => void;
  onReconnect?: () => void;
}

export function useMessengerRealtime({
  userId,
  username,
  onInboxMessageInsert,
  onInboxChange,
  onReconnect,
}: UseMessengerRealtimeOptions) {
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());
  const [connectionState, setConnectionState] =
    useState<ConnectionState>("connected");

  const onInboxMessageInsertRef = useRef(onInboxMessageInsert);
  const onInboxChangeRef = useRef(onInboxChange);
  const onReconnectRef = useRef(onReconnect);
  const wasDisconnectedRef = useRef(false);

  useEffect(() => {
    onInboxMessageInsertRef.current = onInboxMessageInsert;
    onInboxChangeRef.current = onInboxChange;
    onReconnectRef.current = onReconnect;
  }, [onInboxMessageInsert, onInboxChange, onReconnect]);

  // Browser online/offline network listeners
  useEffect(() => {
    const handleOffline = () => {
      wasDisconnectedRef.current = true;
      setConnectionState("offline");
    };
    const handleOnline = () => {
      setConnectionState("reconnecting");
    };

    if (typeof window !== "undefined" && !navigator.onLine) {
      setConnectionState("offline");
    }

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, []);

  // Global Presence + User Inbox Postgres Changes
  useEffect(() => {
    if (!userId) return;

    const presenceChannel = supabase.channel("presence:messenger", {
      config: {
        presence: {
          key: userId,
        },
      },
    });

    const syncOnlineUsers = () => {
      const state = presenceChannel.presenceState();
      const ids = new Set<string>(Object.keys(state));
      setOnlineUserIds(ids);
    };

    presenceChannel
      .on("presence", { event: "sync" }, syncOnlineUsers)
      .on("presence", { event: "join" }, syncOnlineUsers)
      .on("presence", { event: "leave" }, syncOnlineUsers)
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          setConnectionState("connected");
          await presenceChannel.track({
            user_id: userId,
            username: username ?? "",
            online_at: new Date().toISOString(),
          });
          if (wasDisconnectedRef.current) {
            wasDisconnectedRef.current = false;
            onReconnectRef.current?.();
          }
        } else if (
          status === "TIMED_OUT" ||
          status === "CHANNEL_ERROR" ||
          status === "CLOSED"
        ) {
          wasDisconnectedRef.current = true;
          setConnectionState(navigator.onLine ? "reconnecting" : "offline");
        }
      });

    // RLS-scoped inbox updates for sidebar ordering, unread badges & toasts
    const inboxChannel = supabase
      .channel(`inbox:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          const row = payload.new as {
            id: string;
            conversation_id: string;
            sender_id: string;
            content: string | null;
            created_at: string;
          };
          onInboxMessageInsertRef.current?.(row);
          onInboxChangeRef.current?.();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
        },
        () => {
          onInboxChangeRef.current?.();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "conversation_participants",
        },
        () => {
          onInboxChangeRef.current?.();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(presenceChannel);
      supabase.removeChannel(inboxChannel);
    };
  }, [userId, username]);

  return {
    onlineUserIds,
    connectionState,
  };
}
