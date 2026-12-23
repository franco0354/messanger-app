"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  Monitor,
  Moon,
  Pencil,
  Shield,
  Sun,
  UserMinus,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { supabase, type Profile } from "@/lib/supabase";
import { useTheme } from "@/context/theme-context";
import type { ThemePreference } from "@/lib/design-tokens";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import Nav from "../components/navbar";
import EditProfilePictures from "./edit-profile-picture";
import { cn } from "@/lib/utils";

export default function UserProfile({
  params,
}: {
  params: Promise<{ dynamicId: string }>;
}) {
  const resolvedParams = use(params);
  const { preference, setPreference } = useTheme();
  const [userData, setUserData] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isFriend, setIsFriend] = useState(false);
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [readReceiptsEnabled, setReadReceiptsEnabled] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (!currentUser) {
        window.location.replace("/");
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (!currentUser) {
        window.location.replace("/");
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    setError(null);
    setLoading(true);

    const fetchProfile = async () => {
      const { data, error: fetchError } = await supabase
        .from("profiles")
        .select("id, id_number, user_link, username, profile_picture, is_online")
        .eq("user_link", resolvedParams.dynamicId)
        .maybeSingle();

      if (fetchError) {
        setError("Failed to load profile. Please try again.");
      } else {
        setUserData((data as Profile) || null);
      }
      setLoading(false);
    };

    fetchProfile();

    const channel = supabase
      .channel(`profile-${resolvedParams.dynamicId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "profiles",
          filter: `user_link=eq.${resolvedParams.dynamicId}`,
        },
        (payload) => {
          setUserData(payload.new as Profile);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [resolvedParams.dynamicId]);

  useEffect(() => {
    if (!user || !userData || user.id === userData.id) return;

    supabase
      .from("friendships")
      .select("id")
      .eq("user_id", user.id)
      .eq("friend_id", userData.id)
      .maybeSingle()
      .then(({ data }) => {
        setIsFriend(Boolean(data));
      });
  }, [user, userData]);

  const handleUpdateProfile = async () => {
    const trimmed = editName.trim();
    if (trimmed.length < 2) {
      toast.error("Display name must be at least 2 characters");
      return;
    }
    if (!user) return;

    setSavingName(true);
    try {
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ username: trimmed })
        .eq("id", user.id);

      if (updateError) {
        toast.error("Failed to update display name");
        return;
      }

      setUserData((prev) => (prev ? { ...prev, username: trimmed } : prev));
      setEditSheetOpen(false);
      toast.success("Profile updated");
    } finally {
      setSavingName(false);
    }
  };

  const handleToggleFriend = async () => {
    if (!user || !userData) return;

    if (isFriend) {
      const { error: deleteError } = await supabase
        .from("friendships")
        .delete()
        .eq("user_id", user.id)
        .eq("friend_id", userData.id);

      if (deleteError) {
        toast.error("Failed to remove contact");
        return;
      }
      setIsFriend(false);
      toast.success("Contact removed");
    } else {
      const { error: insertError } = await supabase
        .from("friendships")
        .insert({
          user_id: user.id,
          friend_id: userData.id,
        });

      if (insertError) {
        toast.error("Failed to add contact");
        return;
      }
      setIsFriend(true);
      toast.success("Contact added");
    }
  };

  if (loading) {
    return (
      <div className="min-h-dvh bg-canvas">
        <Nav />
        <div className="max-w-xl mx-auto px-4 py-10 space-y-6">
          <div className="flex flex-col items-center gap-3">
            <div className="w-20 h-20 rounded-full skeleton-shimmer" />
            <div className="h-5 w-36 rounded-full skeleton-shimmer" />
            <div className="h-3.5 w-24 rounded-full skeleton-shimmer" />
          </div>
          <div className="h-44 rounded-[16px] skeleton-shimmer" />
        </div>
      </div>
    );
  }

  if (error || !userData) {
    return (
      <div className="min-h-dvh bg-canvas flex flex-col">
        <Nav />
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
          <h1 className="text-[20px] font-semibold text-ink-primary">
            {error ? "Something went wrong" : "User not found"}
          </h1>
          <p className="text-[14px] text-ink-secondary mt-1.5 max-w-xs">
            {error || "The profile you're looking for doesn't exist."}
          </p>
          <Button asChild variant="primary" className="mt-6">
            <Link href="/messages">Back to Messages</Link>
          </Button>
        </div>
      </div>
    );
  }

  const isOwnProfile = userData.id === user?.id;
  const themeOptions: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
    { value: "system", label: "System", icon: Monitor },
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
  ];

  return (
    <div className="min-h-dvh bg-canvas text-ink-primary">
      <Nav />

      <main className="max-w-xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
        {/* Back link */}
        <Link
          href="/messages"
          className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-secondary hover:text-ink-primary transition-colors"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
          Messages
        </Link>

        {/* Centered Profile Hero */}
        <section className="flex flex-col items-center text-center">
          <div className="relative">
            <Avatar
              src={userData.profile_picture}
              name={userData.username || "User"}
              size="xl"
              isOnline={userData.is_online}
              showPresence
            />
            {isOwnProfile ? <EditProfilePictures /> : null}
          </div>

          <h1 className="text-[24px] leading-[30px] tracking-[-0.02em] font-semibold text-ink-primary mt-4">
            {userData.username || "Anonymous User"}
          </h1>
          <p className="text-[14px] text-ink-secondary mt-0.5">
            @{userData.user_link}
          </p>

          {!isOwnProfile ? (
            <Button
              type="button"
              variant={isFriend ? "secondary" : "primary"}
              onClick={handleToggleFriend}
              className="mt-5"
            >
              {isFriend ? (
                <>
                  <UserMinus className="w-4 h-4" strokeWidth={1.5} />
                  Remove contact
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" strokeWidth={1.5} />
                  Add contact
                </>
              )}
            </Button>
          ) : null}
        </section>

        {/* Own Profile Settings Rows */}
        {isOwnProfile ? (
          <div className="space-y-6">
            {/* Account group */}
            <section className="space-y-2">
              <p className="text-[12px] font-semibold text-ink-tertiary px-2">
                Account
              </p>
              <div className="rounded-[16px] bg-surface border border-hairline divide-y divide-hairline overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    setEditName(userData.username || "");
                    setEditSheetOpen(true);
                  }}
                  className="w-full flex items-center justify-between gap-3 px-4 h-14 text-left hover:bg-surface-subtle transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3 text-[15px] text-ink-primary">
                    <Pencil
                      className="w-4 h-4 text-ink-secondary"
                      strokeWidth={1.5}
                    />
                    Display name
                  </span>
                  <span className="flex items-center gap-1.5 text-[14px] text-ink-secondary">
                    <span className="truncate max-w-[160px]">
                      {userData.username}
                    </span>
                    <ChevronRight className="w-4 h-4 text-ink-tertiary" strokeWidth={1.5} />
                  </span>
                </button>
              </div>
            </section>

            {/* Appearance group */}
            <section className="space-y-2">
              <p className="text-[12px] font-semibold text-ink-tertiary px-2">
                Appearance
              </p>
              <div className="rounded-[16px] bg-surface border border-hairline p-2 grid grid-cols-3 gap-1.5">
                {themeOptions.map(({ value, label, icon: Icon }) => {
                  const active = preference === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setPreference(value)}
                      aria-pressed={active}
                      className={cn(
                        "flex items-center justify-center gap-2 h-11 rounded-[12px] text-[14px] font-semibold transition-colors cursor-pointer",
                        active
                          ? "bg-brand-soft text-brand-text"
                          : "text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle"
                      )}
                    >
                      <Icon className="w-4 h-4" strokeWidth={1.5} />
                      {label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Preferences & Privacy group */}
            <section className="space-y-2">
              <p className="text-[12px] font-semibold text-ink-tertiary px-2">
                Preferences &amp; Privacy
              </p>
              <div className="rounded-[16px] bg-surface border border-hairline divide-y divide-hairline overflow-hidden">
                <div className="flex items-center justify-between gap-3 px-4 h-14">
                  <span className="flex items-center gap-3 text-[15px] text-ink-primary">
                    <Bell
                      className="w-4 h-4 text-ink-secondary"
                      strokeWidth={1.5}
                    />
                    Message notifications
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={notificationsEnabled}
                    aria-label="Toggle message notifications"
                    onClick={() => setNotificationsEnabled((v) => !v)}
                    className={cn(
                      "relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer",
                      notificationsEnabled ? "bg-brand" : "bg-surface-hover"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-block h-5 w-5 rounded-full bg-white shadow-subtle transition-transform",
                        notificationsEnabled ? "translate-x-5" : "translate-x-0.5"
                      )}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 px-4 h-14">
                  <span className="flex items-center gap-3 text-[15px] text-ink-primary">
                    <Shield
                      className="w-4 h-4 text-ink-secondary"
                      strokeWidth={1.5}
                    />
                    Read receipts
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={readReceiptsEnabled}
                    aria-label="Toggle read receipts"
                    onClick={() => setReadReceiptsEnabled((v) => !v)}
                    className={cn(
                      "relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer",
                      readReceiptsEnabled ? "bg-brand" : "bg-surface-hover"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-block h-5 w-5 rounded-full bg-white shadow-subtle transition-transform",
                        readReceiptsEnabled ? "translate-x-5" : "translate-x-0.5"
                      )}
                    />
                  </button>
                </div>
              </div>
            </section>
          </div>
        ) : null}
      </main>

      {/* Edit Display Name BottomSheet */}
      <BottomSheet
        open={editSheetOpen}
        onClose={() => setEditSheetOpen(false)}
        title="Edit display name"
        description="This is how contacts see you in conversations"
      >
        <div className="space-y-4">
          <Input
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            placeholder="Your display name"
            maxLength={40}
            aria-label="Display name"
          />
          <Button
            type="button"
            variant="primary"
            onClick={handleUpdateProfile}
            disabled={savingName || !editName.trim()}
            className="w-full"
          >
            {savingName ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}
