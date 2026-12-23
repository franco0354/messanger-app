"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useMessages } from "@/hooks/use-messages";
import { useConversationChannel } from "@/hooks/use-conversation-channel";
import { ChatScreenView } from "./chat-screen-view";

interface ChatThreadProps {
  conversationId: string;
  currentUserId: string;
  currentUsername: string;
  currentUserAvatar: string | null;
  onlineUserIds: Set<string>;
  onMarkedRead: (conversationId: string) => void;
  onToggleMute: (conversationId: string, muted: boolean) => void;
  onTogglePin?: (conversationId: string, pinned: boolean) => void;
  onToggleArchive?: (conversationId: string, archived: boolean) => void;
  reconnectCounter: number;
}

export function ChatThread({
  conversationId,
  currentUserId,
  currentUsername,
  currentUserAvatar,
  onlineUserIds,
  onMarkedRead,
  onToggleMute,
  onTogglePin,
  onToggleArchive,
  reconnectCounter,
}: ChatThreadProps) {
  const router = useRouter();

  const {
    conversation,
    messages,
    isLoading,
    isLoadingOlder,
    hasMore,
    notFoundOrForbidden,
    reloadMessages,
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
  } = useMessages({
    conversationId,
    currentUserId,
    currentUsername,
    currentUserAvatar,
    onMarkedRead,
  });

  const { typingUsers, sendTyping } = useConversationChannel({
    conversationId,
    currentUserId,
    currentUsername,
    onMessageInsert: handleRealtimeInsert,
    onMessageUpdate: handleRealtimeUpdate,
    onReactionInsert: handleRealtimeReactionInsert,
    onReactionDelete: handleRealtimeReactionDelete,
    onParticipantReadUpdate: handleParticipantReadUpdate,
  });

  useEffect(() => {
    if (reconnectCounter > 0) {
      reloadMessages();
    }
  }, [reconnectCounter, reloadMessages]);

  return (
    <ChatScreenView
      conversationId={conversationId}
      conversation={conversation}
      messages={messages}
      currentUserId={currentUserId}
      onlineUserIds={onlineUserIds}
      typingUsers={typingUsers}
      isLoading={isLoading}
      isLoadingOlder={isLoadingOlder}
      hasMore={hasMore}
      notFoundOrForbidden={notFoundOrForbidden}
      uploadMode="server"
      onBack={() => router.push("/messages")}
      onLoadOlder={loadOlder}
      onSend={sendMessage}
      onTyping={sendTyping}
      onEdit={editMessage}
      onDelete={deleteMessage}
      onToggleReaction={toggleReaction}
      onRetry={retryMessage}
      onDismissFailed={dismissFailedMessage}
      onToggleMute={onToggleMute}
      onTogglePin={onTogglePin}
      onToggleArchive={onToggleArchive}
    />
  );
}
