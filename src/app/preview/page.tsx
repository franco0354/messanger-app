"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Search } from "lucide-react";
import type {
  ConversationSummary,
  MessageItem,
  ReplyPreview,
  TypingUser,
  UploadedAttachmentPayload,
} from "@/lib/messenger/types";
import {
  INITIAL_MOCK_CONVERSATIONS,
  INITIAL_MOCK_MESSAGES,
  MOCK_CONTACTS,
  MOCK_CURRENT_USER,
  MOCK_CURRENT_USER_ID,
  MOCK_ONLINE_USER_IDS,
  SIMULATED_REPLIES,
} from "@/lib/messenger/mock-data";
import { getConversationDisplay } from "@/lib/messenger/format";
import { ChatListView } from "@/components/messenger/chat-list-view";
import { ChatScreenView } from "@/components/messenger/chat-screen-view";
import { EmptyState } from "@/components/messenger/empty-state";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Avatar } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";

/**
 * Interactive Phase 1 Preview — Chat List & Chat Screen
 * Uses the exact same production components as `/messages` backed by realistic
 * interactive state (replies, reactions, voice notes, swipe actions, typing, theme).
 */
export default function MessengerPreviewPage() {
  const [conversations, setConversations] = useState<ConversationSummary[]>(
    () => INITIAL_MOCK_CONVERSATIONS
  );
  const [messagesByConv, setMessagesByConv] = useState<
    Record<string, MessageItem[]>
  >(() => INITIAL_MOCK_MESSAGES);

  const [activeId, setActiveId] = useState<string | null>("conv-maya");
  const [searchQuery, setSearchQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [typingByConv, setTypingByConv] = useState<Record<string, TypingUser[]>>(
    {}
  );
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [contactSearch, setContactSearch] = useState("");
  const replyIndexRef = useRef<Record<string, number>>({});
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach(clearTimeout);
    };
  }, []);

  const schedule = (fn: () => void, delayMs: number) => {
    const id = setTimeout(fn, delayMs);
    timersRef.current.push(id);
  };

  // Filtered + sorted conversations (Pinned first, then newest activity)
  const visibleConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return conversations
      .filter((c) => c.is_archived === showArchived)
      .filter((c) => {
        if (!q) return true;
        const display = getConversationDisplay(c, MOCK_CURRENT_USER_ID);
        const lastContent = c.last_message?.content?.toLowerCase() ?? "";
        return (
          display.title.toLowerCase().includes(q) || lastContent.includes(q)
        );
      })
      .sort((a, b) => {
        if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
        const timeA = a.last_message_at || a.created_at;
        const timeB = b.last_message_at || b.created_at;
        return timeB.localeCompare(timeA);
      });
  }, [conversations, searchQuery, showArchived]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId]
  );

  const activeMessages = useMemo(
    () => (activeId ? messagesByConv[activeId] ?? [] : []),
    [messagesByConv, activeId]
  );

  const typingPreviewMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const [convId, users] of Object.entries(typingByConv)) {
      if (users.length === 1) {
        map[convId] = `${users[0].username.split(" ")[0]} is typing…`;
      } else if (users.length > 1) {
        map[convId] = `${users.length} people typing…`;
      }
    }
    return map;
  }, [typingByConv]);

  const handleSelectConversation = useCallback((id: string) => {
    setActiveId(id);
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, unread_count: 0 } : c))
    );
  }, []);

  const handleUpdatePreference = useCallback(
    (
      conversationId: string,
      patch: Partial<
        Pick<ConversationSummary, "is_muted" | "is_pinned" | "is_archived">
      >
    ) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === conversationId ? { ...c, ...patch } : c))
      );

      if (patch.is_archived !== undefined) {
        toast(patch.is_archived ? "Chat archived" : "Moved to messages", {
          action: {
            label: "Undo",
            onClick: () =>
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === conversationId
                    ? { ...c, is_archived: !patch.is_archived }
                    : c
                )
              ),
          },
        });
      }
    },
    []
  );

  const handleDeleteConversation = useCallback(
    (conversationId: string) => {
      const removed = conversations.find((c) => c.id === conversationId);
      setConversations((prev) => prev.filter((c) => c.id !== conversationId));
      if (activeId === conversationId) {
        setActiveId(null);
      }
      if (removed) {
        toast("Conversation deleted", {
          action: {
            label: "Undo",
            onClick: () => setConversations((prev) => [removed, ...prev]),
          },
        });
      }
    },
    [conversations, activeId]
  );

  const triggerSimulatedReply = useCallback(
    (convId: string) => {
      const conv = conversations.find((c) => c.id === convId);
      if (!conv) return;
      const responder = conv.participants.find(
        (p) => p.user_id !== MOCK_CURRENT_USER_ID
      );
      if (!responder) return;

      // Mark sent message as seen after 650ms, then start typing indicator
      schedule(() => {
        setMessagesByConv((prev) => ({
          ...prev,
          [convId]: (prev[convId] ?? []).map((m) =>
            m.sender_id === MOCK_CURRENT_USER_ID ? { ...m, status: "seen" } : m
          ),
        }));

        setTypingByConv((prev) => ({
          ...prev,
          [convId]: [
            {
              userId: responder.user_id,
              username: responder.username,
              updatedAt: Date.now(),
            },
          ],
        }));
      }, 650);

      // Deliver natural reply after 2.1s
      schedule(() => {
        setTypingByConv((prev) => ({ ...prev, [convId]: [] }));
        const pool = SIMULATED_REPLIES[convId] ?? [
          "Got it — sounds good!",
          "Thanks for the update.",
        ];
        const idx = replyIndexRef.current[convId] ?? 0;
        const replyText = pool[idx % pool.length];
        replyIndexRef.current[convId] = idx + 1;

        const replyMsg: MessageItem = {
          id: `mock-reply-${Date.now()}`,
          conversation_id: convId,
          sender_id: responder.user_id,
          sender_name: responder.username,
          sender_avatar: responder.profile_picture,
          content: replyText,
          reply_to_id: null,
          reply_to: null,
          edited_at: null,
          deleted_at: null,
          created_at: new Date().toISOString(),
          attachments: [],
          reactions: [],
          status: "delivered",
        };

        setMessagesByConv((prev) => ({
          ...prev,
          [convId]: [...(prev[convId] ?? []), replyMsg],
        }));

        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  last_message_at: replyMsg.created_at,
                  last_message: {
                    id: replyMsg.id,
                    sender_id: responder.user_id,
                    sender_name: responder.username,
                    content: replyText,
                    deleted_at: null,
                    created_at: replyMsg.created_at,
                    attachment_count: 0,
                  },
                }
              : c
          )
        );
      }, 2200);
    },
    [conversations]
  );

  const handleSend = useCallback(
    async (payload: {
      content: string | null;
      replyTo: ReplyPreview | null;
      attachments: UploadedAttachmentPayload[];
    }) => {
      if (!activeId) return;
      const now = new Date().toISOString();
      const msgId = `mock-msg-${Date.now()}`;

      const newMsg: MessageItem = {
        id: msgId,
        conversation_id: activeId,
        sender_id: MOCK_CURRENT_USER_ID,
        sender_name: MOCK_CURRENT_USER.username,
        sender_avatar: null,
        content: payload.content,
        reply_to_id: payload.replyTo?.id ?? null,
        reply_to: payload.replyTo,
        edited_at: null,
        deleted_at: null,
        created_at: now,
        attachments: payload.attachments.map((att, idx) => ({
          id: `${msgId}-att-${idx}`,
          message_id: msgId,
          ...att,
        })),
        reactions: [],
        status: "sent",
      };

      setMessagesByConv((prev) => ({
        ...prev,
        [activeId]: [...(prev[activeId] ?? []), newMsg],
      }));

      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeId
            ? {
                ...c,
                last_message_at: now,
                last_message: {
                  id: msgId,
                  sender_id: MOCK_CURRENT_USER_ID,
                  sender_name: MOCK_CURRENT_USER.username,
                  content: payload.content,
                  deleted_at: null,
                  created_at: now,
                  attachment_count: payload.attachments.length,
                },
              }
            : c
        )
      );

      // Transition Sent (✓) -> Delivered (✓✓) -> Seen + reply
      schedule(() => {
        setMessagesByConv((prev) => ({
          ...prev,
          [activeId]: (prev[activeId] ?? []).map((m) =>
            m.id === msgId ? { ...m, status: "delivered" } : m
          ),
        }));
      }, 300);

      triggerSimulatedReply(activeId);
    },
    [activeId, triggerSimulatedReply]
  );

  const handleSendVoiceNote = useCallback(
    async (durationSeconds: number) => {
      if (!activeId) return;
      const now = new Date().toISOString();
      const msgId = `mock-voice-${Date.now()}`;

      const voiceMsg: MessageItem = {
        id: msgId,
        conversation_id: activeId,
        sender_id: MOCK_CURRENT_USER_ID,
        sender_name: MOCK_CURRENT_USER.username,
        sender_avatar: null,
        content: null,
        reply_to_id: null,
        reply_to: null,
        edited_at: null,
        deleted_at: null,
        created_at: now,
        attachments: [
          {
            id: `${msgId}-audio`,
            message_id: msgId,
            storage_path: "demo/recorded-note.webm",
            url: "mock://recorded-voice-note",
            type: "audio",
            mime_type: "audio/webm",
            file_name: "Voice message",
            file_size: durationSeconds * 4200,
            duration_seconds: durationSeconds,
          },
        ],
        reactions: [],
        status: "delivered",
      };

      setMessagesByConv((prev) => ({
        ...prev,
        [activeId]: [...(prev[activeId] ?? []), voiceMsg],
      }));

      const mins = Math.floor(durationSeconds / 60);
      const secs = (durationSeconds % 60).toString().padStart(2, "0");

      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeId
            ? {
                ...c,
                last_message_at: now,
                last_message: {
                  id: msgId,
                  sender_id: MOCK_CURRENT_USER_ID,
                  sender_name: MOCK_CURRENT_USER.username,
                  content: `Voice message · ${mins}:${secs}`,
                  deleted_at: null,
                  created_at: now,
                  attachment_count: 1,
                },
              }
            : c
        )
      );
    },
    [activeId]
  );

  const handleEdit = useCallback(
    (messageId: string, content: string) => {
      if (!activeId) return;
      const now = new Date().toISOString();
      setMessagesByConv((prev) => ({
        ...prev,
        [activeId]: (prev[activeId] ?? []).map((m) =>
          m.id === messageId ? { ...m, content, edited_at: now } : m
        ),
      }));
    },
    [activeId]
  );

  const handleDelete = useCallback(
    (messageId: string) => {
      if (!activeId) return;
      const now = new Date().toISOString();
      setMessagesByConv((prev) => ({
        ...prev,
        [activeId]: (prev[activeId] ?? []).map((m) =>
          m.id === messageId
            ? { ...m, content: null, deleted_at: now, attachments: [] }
            : m
        ),
      }));
    },
    [activeId]
  );

  const handleToggleReaction = useCallback(
    (messageId: string, emoji: string) => {
      if (!activeId) return;
      setMessagesByConv((prev) => ({
        ...prev,
        [activeId]: (prev[activeId] ?? []).map((m) => {
          if (m.id !== messageId) return m;
          const existing = m.reactions.find(
            (r) => r.user_id === MOCK_CURRENT_USER_ID && r.emoji === emoji
          );
          if (existing) {
            return {
              ...m,
              reactions: m.reactions.filter((r) => r.id !== existing.id),
            };
          }
          return {
            ...m,
            reactions: [
              ...m.reactions,
              {
                id: `rx-${Date.now()}`,
                message_id: messageId,
                user_id: MOCK_CURRENT_USER_ID,
                emoji,
                created_at: new Date().toISOString(),
              },
            ],
          };
        }),
      }));
    },
    [activeId]
  );

  const handleRefresh = useCallback(async () => {
    setIsLoadingList(true);
    await new Promise((r) => setTimeout(r, 550));
    setIsLoadingList(false);
  }, []);

  const handleStartContactChat = (contactId: string) => {
    const existing = conversations.find(
      (c) =>
        !c.is_group && c.participants.some((p) => p.user_id === contactId)
    );
    if (existing) {
      if (existing.is_archived) {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === existing.id ? { ...c, is_archived: false } : c
          )
        );
      }
      setShowArchived(false);
      handleSelectConversation(existing.id);
      setNewChatOpen(false);
      return;
    }

    const contact = MOCK_CONTACTS.find((c) => c.user_id === contactId);
    if (!contact) return;

    const now = new Date().toISOString();
    const newId = `conv-${contactId}`;
    const newConv: ConversationSummary = {
      id: newId,
      is_group: false,
      name: null,
      avatar_url: null,
      created_at: now,
      updated_at: now,
      last_message_at: now,
      role: "owner",
      last_read_at: now,
      is_muted: false,
      is_pinned: false,
      is_archived: false,
      participants: [MOCK_CURRENT_USER, contact],
      last_message: null,
      unread_count: 0,
    };

    setConversations((prev) => [newConv, ...prev]);
    setMessagesByConv((prev) => ({ ...prev, [newId]: [] }));
    setActiveId(newId);
    setNewChatOpen(false);
  };

  const filteredContacts = useMemo(() => {
    const q = contactSearch.trim().toLowerCase();
    return MOCK_CONTACTS.filter(
      (c) =>
        !q ||
        c.username.toLowerCase().includes(q) ||
        c.user_link.toLowerCase().includes(q)
    ).sort((a, b) => a.username.localeCompare(b.username));
  }, [contactSearch]);

  return (
    <div className="h-dvh flex overflow-hidden bg-canvas">
      {/* Left Pane: Chat List (full width on mobile when no chat active; fixed pane on desktop) */}
      <div
        className={`${
          activeId ? "hidden md:block" : "block"
        } w-full md:w-[348px] lg:w-[380px] shrink-0 h-full`}
      >
        <ChatListView
          conversations={visibleConversations}
          currentUserId={MOCK_CURRENT_USER_ID}
          activeConversationId={activeId}
          onlineUserIds={MOCK_ONLINE_USER_IDS}
          typingMap={typingPreviewMap}
          isLoading={isLoadingList}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          showArchived={showArchived}
          onToggleArchived={setShowArchived}
          onSelectConversation={handleSelectConversation}
          onUpdatePreference={handleUpdatePreference}
          onDeleteConversation={handleDeleteConversation}
          onNewChat={() => setNewChatOpen(true)}
          onRefresh={handleRefresh}
        />
      </div>

      {/* Right Pane: Chat Screen */}
      <main
        className={`${
          activeId ? "flex" : "hidden md:flex"
        } flex-1 flex-col min-w-0 h-full bg-canvas`}
      >
        {activeId && activeConversation ? (
          <ChatScreenView
            conversationId={activeId}
            conversation={activeConversation}
            messages={activeMessages}
            currentUserId={MOCK_CURRENT_USER_ID}
            onlineUserIds={MOCK_ONLINE_USER_IDS}
            typingUsers={typingByConv[activeId] ?? []}
            isLoading={false}
            uploadMode="local"
            onBack={() => setActiveId(null)}
            onSend={handleSend}
            onSendVoiceNote={handleSendVoiceNote}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onToggleReaction={handleToggleReaction}
            onRetry={() => {}}
            onDismissFailed={() => {}}
            onToggleMute={(id, muted) =>
              handleUpdatePreference(id, { is_muted: muted })
            }
            onTogglePin={(id, pinned) =>
              handleUpdatePreference(id, { is_pinned: pinned })
            }
            onToggleArchive={(id, archived) =>
              handleUpdatePreference(id, { is_archived: archived })
            }
            onDeleteConversation={handleDeleteConversation}
            onStartCall={(kind) =>
              toast(
                kind === "voice"
                  ? "Voice Call screen coming in Phase 2"
                  : "Video Call screen coming in Phase 2"
              )
            }
          />
        ) : (
          <div className="flex-1 flex items-center justify-center bg-canvas">
            <EmptyState
              variant="no-selection"
              title="Select a conversation"
              description="Pick a thread from the list or start a fresh conversation."
              actionLabel="New message"
              onAction={() => setNewChatOpen(true)}
            />
          </div>
        )}
      </main>

      {/* Lightweight New Chat Sheet for Preview */}
      <BottomSheet
        open={newChatOpen}
        onClose={() => {
          setNewChatOpen(false);
          setContactSearch("");
        }}
        title="New message"
        description="Choose someone to message"
      >
        <div className="space-y-3">
          <Input
            shape="pill"
            value={contactSearch}
            onChange={(e) => setContactSearch(e.target.value)}
            onClear={() => setContactSearch("")}
            placeholder="Search people"
            aria-label="Search contacts"
            leadingIcon={<Search className="w-4 h-4" strokeWidth={1.5} />}
          />

          <div className="max-h-72 overflow-y-auto calm-scroll divide-y divide-hairline -mx-1 px-1">
            {filteredContacts.map((contact) => (
              <button
                key={contact.user_id}
                type="button"
                onClick={() => handleStartContactChat(contact.user_id)}
                className="w-full flex items-center gap-3 px-2 py-2.5 rounded-[12px] hover:bg-surface-subtle transition-colors text-left cursor-pointer"
              >
                <Avatar
                  src={contact.profile_picture}
                  name={contact.username}
                  size="sm"
                  isOnline={MOCK_ONLINE_USER_IDS.has(contact.user_id)}
                  showPresence
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold text-ink-primary truncate">
                    {contact.username}
                  </p>
                  <p className="text-[12px] text-ink-secondary truncate">
                    @{contact.user_link}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
