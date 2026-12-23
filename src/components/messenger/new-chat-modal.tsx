"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Search, UserPlus, Users, X } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { SearchUserResult } from "@/lib/messenger/types";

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
        // ignore
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [open, query]);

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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <DialogHeader>
          <DialogTitle>New Conversation</DialogTitle>
          <DialogDescription>
            Start a direct message or create a group chat.
          </DialogDescription>
        </DialogHeader>

        {/* Mode toggle */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setMode("dm")}
            className={`flex items-center justify-center gap-2 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              mode === "dm"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            Direct Message
          </button>
          <button
            type="button"
            onClick={() => setMode("group")}
            className={`flex items-center justify-center gap-2 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              mode === "group"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Group Chat
          </button>
        </div>

        {/* Group name input */}
        {mode === "group" && (
          <div className="space-y-2">
            <Input
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group name (e.g. Weekend Trip)"
              maxLength={80}
              aria-label="Group name"
            />
            {selectedUsers.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedUsers.map((u) => (
                  <span
                    key={u.id}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                  >
                    {u.username}
                    <button
                      type="button"
                      aria-label={`Remove ${u.username}`}
                      onClick={() => toggleGroupMember(u)}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* User search input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people by name or handle..."
            className="pl-9"
            aria-label="Search users"
          />
        </div>

        {/* Results */}
        <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 -mx-2 px-2">
          {isSearching ? (
            <div className="py-8 flex items-center justify-center text-slate-400">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
          ) : users.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No users found.
            </p>
          ) : (
            users.map((u) => {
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
                  className="w-full flex items-center justify-between gap-3 py-2.5 px-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative shrink-0">
                      {u.profile_picture ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={u.profile_picture}
                          alt={u.username}
                          className="w-9 h-9 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-xs font-semibold flex items-center justify-center">
                          {u.username.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <span
                        className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-slate-900 ${
                          online ? "bg-emerald-500" : "bg-slate-400"
                        }`}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {u.username}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {u.user_link ? `@${u.user_link}` : ""}
                      </p>
                    </div>
                  </div>

                  {mode === "group" && (
                    <div
                      className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                        isSelected
                          ? "bg-blue-600 border-blue-600 text-white"
                          : "border-slate-300 dark:border-slate-600"
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3" />}
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>

        {mode === "group" && (
          <Button
            type="button"
            onClick={createGroup}
            disabled={
              isSubmitting || !groupName.trim() || selectedUsers.length === 0
            }
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : null}
            Create Group ({selectedUsers.length} selected)
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
