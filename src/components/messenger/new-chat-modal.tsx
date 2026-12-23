"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Search, UserPlus, Users, X } from "lucide-react";
import { toast } from "sonner";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import type { SearchUserResult } from "@/lib/messenger/types";
import { cn } from "@/lib/utils";

interface NewChatModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onlineUserIds: Set<string>;
  onCreated: () => void;
}

export function NewChatModal({
  open,
  onOpenChange,
  onlineUserIds,
  onCreated,
}: NewChatModalProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"dm" | "group">("dm");
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<SearchUserResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectedUsers, setSelectedUsers] = useState<SearchUserResult[]>([]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setGroupName("");
      setSelectedUsers([]);
      setMode("dm");
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(
          `/api/users/search?q=${encodeURIComponent(query.trim())}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = (await res.json()) as { users: SearchUserResult[] };
          setUsers(data.users ?? []);
        }
      } catch {
        // ignore transient network errors
      } finally {
        setIsSearching(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [open, query]);

  // Group contacts alphabetically by first character
  const groupedUsers = useMemo(() => {
    const groups = new Map<string, SearchUserResult[]>();
    for (const u of users) {
      const first = (u.username.trim()[0] || "#").toUpperCase();
      const key = /[A-Z]/.test(first) ? first : "#";
      const list = groups.get(key) ?? [];
      list.push(u);
      groups.set(key, list);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [users]);

  const startDirectMessage = async (targetUserId: string) => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "dm", targetUserId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to start conversation");
        return;
      }
      onOpenChange(false);
      onCreated();
      router.push(`/messages/${data.id}`);
    } catch {
      toast.error("Failed to start conversation");
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleGroupMember = (user: SearchUserResult) => {
    setSelectedUsers((prev) =>
      prev.some((u) => u.id === user.id)
        ? prev.filter((u) => u.id !== user.id)
        : [...prev, user]
    );
  };

  const createGroup = async () => {
    if (!groupName.trim()) {
      toast.error("Please enter a group name");
      return;
    }
    if (selectedUsers.length === 0) {
      toast.error("Select at least one member");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "group",
          name: groupName.trim(),
          memberIds: selectedUsers.map((u) => u.id),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to create group chat");
        return;
      }
      onOpenChange(false);
      onCreated();
      router.push(`/messages/${data.id}`);
    } catch {
      toast.error("Failed to create group chat");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={() => onOpenChange(false)}
      title="New message"
      description="Start a direct chat or create a group"
    >
      <div className="space-y-4">
        {/* Segmented DM / Group Switcher */}
        <div
          role="tablist"
          aria-label="Conversation type"
          className="relative grid grid-cols-2 p-1 rounded-full bg-surface-subtle border border-hairline"
        >
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-surface shadow-subtle transition-transform duration-200 ease-out",
              mode === "group" ? "translate-x-[calc(100%+4px)]" : "translate-x-0"
            )}
          />
          <button
            type="button"
            role="tab"
            aria-selected={mode === "dm"}
            onClick={() => setMode("dm")}
            className={cn(
              "relative z-10 flex items-center justify-center gap-1.5 h-9 rounded-full text-[13px] font-semibold transition-colors cursor-pointer",
              mode === "dm" ? "text-ink-primary" : "text-ink-secondary"
            )}
          >
            <UserPlus className="w-3.5 h-3.5" strokeWidth={1.5} />
            Direct
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "group"}
            onClick={() => setMode("group")}
            className={cn(
              "relative z-10 flex items-center justify-center gap-1.5 h-9 rounded-full text-[13px] font-semibold transition-colors cursor-pointer",
              mode === "group" ? "text-ink-primary" : "text-ink-secondary"
            )}
          >
            <Users className="w-3.5 h-3.5" strokeWidth={1.5} />
            Group
          </button>
        </div>

        {/* Group name + selected pills */}
        {mode === "group" ? (
          <div className="space-y-2.5">
            <Input
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group name (e.g. Weekend Trip)"
              maxLength={80}
              aria-label="Group name"
            />
            {selectedUsers.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {selectedUsers.map((u) => (
                  <span
                    key={u.id}
                    className="inline-flex items-center gap-1 px-2.5 h-7 rounded-full text-[12px] font-semibold bg-brand-soft text-brand-text"
                  >
                    {u.username}
                    <button
                      type="button"
                      aria-label={`Remove ${u.username}`}
                      onClick={() => toggleGroupMember(u)}
                      className="hover:opacity-75 cursor-pointer"
                    >
                      <X className="w-3 h-3" strokeWidth={1.75} />
                    </button>
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Sticky Pill Search */}
        <Input
          shape="pill"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onClear={() => setQuery("")}
          placeholder="Search people by name or handle"
          aria-label="Search users"
          leadingIcon={<Search className="w-4 h-4" strokeWidth={1.5} />}
        />

        {/* Alphabetical Contact List */}
        <div className="max-h-64 overflow-y-auto calm-scroll -mx-1 px-1 space-y-3">
          {isSearching ? (
            <div className="py-6 space-y-2.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 px-2 py-1.5">
                  <div className="w-9 h-9 rounded-full skeleton-shimmer shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 w-28 rounded-full skeleton-shimmer" />
                    <div className="h-2.5 w-20 rounded-full skeleton-shimmer" />
                  </div>
                </div>
              ))}
            </div>
          ) : groupedUsers.length === 0 ? (
            <p className="py-8 text-center text-[14px] text-ink-secondary">
              No people found
            </p>
          ) : (
            groupedUsers.map(([letter, list]) => (
              <div key={letter} className="space-y-0.5">
                <p className="px-2 pb-1 text-[12px] font-semibold text-ink-tertiary">
                  {letter}
                </p>
                {list.map((u) => {
                  const isSelected = selectedUsers.some((s) => s.id === u.id);
                  const online = onlineUserIds.has(u.id);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        mode === "dm"
                          ? startDirectMessage(u.id)
                          : toggleGroupMember(u)
                      }
                      className="w-full flex items-center justify-between gap-3 py-2 px-2 rounded-[12px] hover:bg-surface-subtle transition-colors text-left cursor-pointer disabled:opacity-50"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar
                          src={u.profile_picture}
                          name={u.username}
                          size="sm"
                          isOnline={online}
                          showPresence
                        />
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-ink-primary truncate">
                            {u.username}
                          </p>
                          {u.user_link ? (
                            <p className="text-[12px] text-ink-secondary truncate">
                              @{u.user_link}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      {mode === "group" ? (
                        <div
                          className={cn(
                            "w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors",
                            isSelected
                              ? "bg-brand border-brand text-brand-foreground"
                              : "border-hairline-strong"
                          )}
                        >
                          {isSelected ? (
                            <Check className="w-3 h-3" strokeWidth={2} />
                          ) : null}
                        </div>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {mode === "group" ? (
          <Button
            type="button"
            variant="primary"
            onClick={createGroup}
            disabled={
              isSubmitting || !groupName.trim() || selectedUsers.length === 0
            }
            className="w-full"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
            ) : null}
            Create group ({selectedUsers.length})
          </Button>
        ) : null}
      </div>
    </BottomSheet>
  );
}
