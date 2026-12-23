"use client";

import { useState } from "react";
import Link from "next/link";
import { LogOut, User as UserIcon } from "lucide-react";
import type { ConversationSummary } from "@/lib/messenger/types";
import { supabase, type Profile } from "@/lib/supabase";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar } from "@/components/ui/avatar";
import { ChatListView } from "./chat-list-view";
import { NewChatModal } from "./new-chat-modal";

interface ConversationSidebarProps {
  conversations: ConversationSummary[];
  currentUserId: string;
  currentProfile: Profile | null;
  currentEmail?: string;
  activeConversationId: string | null;
  onlineUserIds: Set<string>;
  isLoading: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  showArchived: boolean;
  onToggleArchived: (archived: boolean) => void;
  onUpdatePreference: (
    conversationId: string,
    patch: Partial<
      Pick<ConversationSummary, "is_muted" | "is_pinned" | "is_archived">
    >
  ) => void;
  onRefresh: () => void;
}

export function ConversationSidebar({
  conversations,
  currentUserId,
  currentProfile,
  currentEmail,
  activeConversationId,
  onlineUserIds,
  isLoading,
  searchQuery,
  onSearchChange,
  showArchived,
  onToggleArchived,
  onUpdatePreference,
  onRefresh,
}: ConversationSidebarProps) {
  const [newChatOpen, setNewChatOpen] = useState(false);

  const displayName =
    currentProfile?.username || currentEmail?.split("@")[0] || "Account";
  const profileSlug =
    currentProfile?.user_link || currentEmail?.split("@")[0] || "";

  const handleSignOut = async () => {
    await supabase
      .from("profiles")
      .update({ is_online: false })
      .eq("id", currentUserId);
    await supabase.auth.signOut();
  };

  const profileMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          className="ml-0.5 flex h-10 w-10 items-center justify-center rounded-full hover:ring-2 hover:ring-brand/30 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 cursor-pointer"
        >
          <Avatar
            src={currentProfile?.profile_picture}
            name={displayName}
            size="sm"
            isOnline
            showPresence
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-52 p-1.5 bg-surface border border-hairline shadow-float rounded-[12px]"
      >
        <DropdownMenuLabel className="px-2.5 py-2">
          <p className="text-[14px] font-semibold text-ink-primary truncate">
            {displayName}
          </p>
          {currentEmail ? (
            <p className="text-[12px] font-normal text-ink-secondary truncate mt-0.5">
              {currentEmail}
            </p>
          ) : null}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="my-1 bg-hairline" />
        {profileSlug ? (
          <DropdownMenuItem asChild className="cursor-pointer rounded-[8px] px-2.5 py-2 text-[14px]">
            <Link href={`/${profileSlug}`}>
              <UserIcon className="mr-2.5 h-4 w-4 text-ink-secondary" strokeWidth={1.5} />
              Profile
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem
          onClick={handleSignOut}
          className="cursor-pointer rounded-[8px] px-2.5 py-2 text-[14px] text-danger focus:text-danger focus:bg-danger-soft"
        >
          <LogOut className="mr-2.5 h-4 w-4" strokeWidth={1.5} />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <>
      <ChatListView
        conversations={conversations}
        currentUserId={currentUserId}
        activeConversationId={activeConversationId}
        onlineUserIds={onlineUserIds}
        isLoading={isLoading}
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        showArchived={showArchived}
        onToggleArchived={onToggleArchived}
        getHref={(id) => `/messages/${id}`}
        onUpdatePreference={onUpdatePreference}
        onNewChat={() => setNewChatOpen(true)}
        onRefresh={onRefresh}
        headerRightSlot={profileMenu}
      />

      <NewChatModal
        open={newChatOpen}
        onOpenChange={setNewChatOpen}
        onlineUserIds={onlineUserIds}
        onCreated={onRefresh}
      />
    </>
  );
}
