"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { RefreshCw, WifiOff } from "lucide-react";
import { supabase, type Profile } from "@/lib/supabase";
import { Login03 } from "@/app/components/login-03";
import { useConversations } from "@/hooks/use-conversations";
import { useMessengerRealtime } from "@/hooks/use-messenger-realtime";
import { ConversationSidebar } from "./conversation-sidebar";
import { ChatThread } from "./chat-thread";
import { ChatListSkeleton } from "./skeletons";
import { EmptyState } from "./empty-state";
import { NewChatModal } from "./new-chat-modal";

export function MessengerShell() {
  const params = useParams<{ conversationId?: string }>();
  const activeConversationId =
    typeof params?.conversationId === "string" ? params.conversationId : null;

  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [reconnectCounter, setReconnectCounter] = useState(0);
  const [emptyNewChatOpen, setEmptyNewChatOpen] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user: currentUser } }) => {
      setUser(currentUser ?? null);
      setAuthReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthReady(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      return;
    }

    supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setProfile(data as Profile);
      });
  }, [user]);

  const {
    conversations,
    isLoading,
    searchQuery,
    setSearchQuery,
    showArchived,
    setShowArchived,
    refreshConversations,
    handleIncomingInboxMessage,
    updatePreference,
    clearLocalUnread,
  } = useConversations({
    currentUserId: user?.id ?? null,
    activeConversationId,
  });

  const handleReconnect = useCallback(() => {
    refreshConversations(true);
    setReconnectCounter((c) => c + 1);
  }, [refreshConversations]);

  const handleInboxChange = useCallback(() => {
    refreshConversations(true);
  }, [refreshConversations]);

  const { onlineUserIds, connectionState } = useMessengerRealtime({
    userId: user?.id ?? null,
    username: profile?.username,
    onInboxMessageInsert: handleIncomingInboxMessage,
    onInboxChange: handleInboxChange,
    onReconnect: handleReconnect,
  });

  if (!authReady) {
    return (
      <div className="h-dvh flex bg-canvas">
        <div className="w-full md:w-[360px] bg-surface border-r border-hairline pt-6">
          <div className="px-5 pb-4">
            <div className="h-8 w-32 rounded-full skeleton-shimmer" />
          </div>
          <ChatListSkeleton />
        </div>
        <div className="hidden md:flex flex-1 items-center justify-center bg-canvas" />
      </div>
    );
  }

  if (!user) {
    return <Login03 />;
  }

  return (
    <div className="h-dvh flex flex-col overflow-hidden bg-canvas">
      {/* Subtle connection banner only when degraded */}
      {connectionState !== "connected" ? (
        <div
          role="status"
          aria-live="assertive"
          className={`flex items-center justify-center gap-2 px-4 py-1.5 text-[12px] font-semibold ${
            connectionState === "offline"
              ? "bg-danger text-white"
              : "bg-surface-subtle text-ink-primary border-b border-hairline"
          }`}
        >
          {connectionState === "offline" ? (
            <>
              <WifiOff className="w-3.5 h-3.5" strokeWidth={1.5} />
              Offline — waiting to reconnect
            </>
          ) : (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-brand-text" strokeWidth={1.5} />
              Reconnecting…
            </>
          )}
        </div>
      ) : null}

      {/* Responsive 2-Pane Desktop / Single-Pane Mobile */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <div
          className={`${
            activeConversationId ? "hidden md:block" : "block"
          } w-full md:w-[348px] lg:w-[380px] shrink-0 h-full`}
        >
          <ConversationSidebar
            conversations={conversations}
            currentUserId={user.id}
            currentProfile={profile}
            currentEmail={user.email}
            activeConversationId={activeConversationId}
            onlineUserIds={onlineUserIds}
            isLoading={isLoading}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            showArchived={showArchived}
            onToggleArchived={setShowArchived}
            onUpdatePreference={updatePreference}
            onRefresh={() => refreshConversations(true)}
          />
        </div>

        <main
          className={`${
            activeConversationId ? "flex" : "hidden md:flex"
          } flex-1 flex-col min-w-0 h-full bg-canvas`}
        >
          {activeConversationId ? (
            <ChatThread
              conversationId={activeConversationId}
              currentUserId={user.id}
              currentUsername={
                profile?.username || user.email?.split("@")[0] || "User"
              }
              currentUserAvatar={profile?.profile_picture ?? null}
              onlineUserIds={onlineUserIds}
              onMarkedRead={clearLocalUnread}
              onToggleMute={(id, muted) =>
                updatePreference(id, { is_muted: muted })
              }
              onTogglePin={(id, pinned) =>
                updatePreference(id, { is_pinned: pinned })
              }
              onToggleArchive={(id, archived) =>
                updatePreference(id, { is_archived: archived })
              }
              reconnectCounter={reconnectCounter}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center bg-canvas">
              <EmptyState
                variant="no-selection"
                title="Select a conversation"
                description="Choose a thread from the left or start a new direct or group chat."
                actionLabel="New message"
                onAction={() => setEmptyNewChatOpen(true)}
              />
            </div>
          )}
        </main>
      </div>

      <NewChatModal
        open={emptyNewChatOpen}
        onOpenChange={setEmptyNewChatOpen}
        onlineUserIds={onlineUserIds}
        onCreated={() => refreshConversations(true)}
      />
    </div>
  );
}
