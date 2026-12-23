"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import {
  LogOut,
  MessageCircleMore,
  Monitor,
  Moon,
  Sun,
  User as UserIcon,
} from "lucide-react";
import { supabase, type Profile } from "@/lib/supabase";
import { useUnread } from "@/context/unread-context";
import { useTheme } from "@/context/theme-context";
import { APP_META } from "@/lib/design-tokens";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Login03 } from "./login-03";
import { BrandMark } from "./brand-mark";

export default function Nav() {
  const [user, setUser] = useState<User | null>(null);
  const [isClient, setIsClient] = useState(false);
  const { preference, cycleTheme } = useTheme();
  const [profile, setProfile] = useState<Profile | null>(null);
  const { totalUnread } = useUnread();

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!isClient) return;

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [isClient]);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      return;
    }

    const fetchProfile = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("id, id_number, user_link, username, profile_picture, is_online")
        .eq("id", user.id)
        .single();
      if (data) {
        setProfile(data as Profile);
      }
    };

    fetchProfile();

    const channel = supabase
      .channel(`navbar-profile-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "profiles",
          filter: `id=eq.${user.id}`,
        },
        (payload) => {
          setProfile(payload.new as Profile);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const logOut = async () => {
    if (user) {
      await supabase
        .from("profiles")
        .update({ is_online: false })
        .eq("id", user.id);
    }
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("Sign out error:", error);
      return;
    }
    setUser(null);
  };

  if (!isClient) return null;
  if (!user) return <Login03 />;

  const profileSlug = profile?.user_link || user.email?.split("@")[0] || "";
  const displayName = profile?.username || profileSlug || "Account";

  return (
    <header className="sticky top-0 z-20 glass-surface border-b border-hairline">
      <div className="max-w-5xl mx-auto flex justify-between items-center px-4 sm:px-6 h-16">
        <Link href="/messages" className="flex items-center gap-2.5 group">
          <div className="relative">
            <BrandMark size="sm" />
            {totalUnread > 0 ? (
              <span
                aria-label={`${totalUnread} unread messages`}
                className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-brand text-brand-foreground text-[10px] font-semibold flex items-center justify-center ring-2 ring-surface"
              >
                {totalUnread > 99 ? "99+" : totalUnread}
              </span>
            ) : null}
          </div>
          <span className="text-[16px] font-semibold tracking-[-0.015em] text-ink-primary">
            {APP_META.name}
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={cycleTheme}
            aria-label={`Theme: ${preference}`}
            className="flex h-10 w-10 items-center justify-center rounded-full text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle transition-colors cursor-pointer"
          >
            {preference === "system" ? (
              <Monitor className="w-[18px] h-[18px]" strokeWidth={1.5} />
            ) : preference === "dark" ? (
              <Moon className="w-[18px] h-[18px]" strokeWidth={1.5} />
            ) : (
              <Sun className="w-[18px] h-[18px]" strokeWidth={1.5} />
            )}
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Account menu"
                className="flex h-10 w-10 items-center justify-center rounded-full hover:ring-2 hover:ring-brand/30 transition-all cursor-pointer"
              >
                <Avatar
                  src={profile?.profile_picture}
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
                {profileSlug ? (
                  <p className="text-[12px] font-normal text-ink-secondary truncate mt-0.5">
                    @{profileSlug}
                  </p>
                ) : null}
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="my-1 bg-hairline" />
              <DropdownMenuGroup>
                {profileSlug ? (
                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer rounded-[8px] px-2.5 py-2 text-[14px]"
                  >
                    <Link href={`/${profileSlug}`}>
                      <UserIcon
                        className="mr-2.5 h-4 w-4 text-ink-secondary"
                        strokeWidth={1.5}
                      />
                      Profile &amp; Settings
                    </Link>
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem
                  asChild
                  className="cursor-pointer rounded-[8px] px-2.5 py-2 text-[14px]"
                >
                  <Link
                    href="/messages"
                    className="flex items-center justify-between w-full"
                  >
                    <span className="flex items-center">
                      <MessageCircleMore
                        className="mr-2.5 h-4 w-4 text-ink-secondary"
                        strokeWidth={1.5}
                      />
                      Messages
                    </span>
                    {totalUnread > 0 ? (
                      <Badge variant="accent">
                        {totalUnread > 99 ? "99+" : totalUnread}
                      </Badge>
                    ) : null}
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator className="my-1 bg-hairline" />
              <DropdownMenuItem
                onClick={logOut}
                className="cursor-pointer rounded-[8px] px-2.5 py-2 text-[14px] text-danger focus:text-danger focus:bg-danger-soft"
              >
                <LogOut className="mr-2.5 h-4 w-4" strokeWidth={1.5} />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
