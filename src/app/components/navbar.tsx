"use client";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import Image from "next/image";
import Link from "next/link";
import { supabase, type Profile } from "@/lib/supabase";
import { useUnread } from "@/context/unread-context";
import { useTheme } from "@/context/theme-context";
import {
  LogOut,
  User as UserIcon,
  Moon,
  Sun,
  MessageCircleMore,
} from "lucide-react";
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
import { APP_META } from "@/lib/design-tokens";

export default function Nav() {
  const [user, setUser] = useState<User | null>(null);
  const [isClient, setIsClient] = useState(false);
  const { resolvedTheme, setPreference } = useTheme();
  const mode = resolvedTheme;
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
      const currentUser = session?.user ?? null;
      setUser(currentUser);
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
        .select("*")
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

  const toggleMode = () => {
    setPreference(mode === "light" ? "dark" : "light");
  };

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

  if (!isClient) {
    return null;
  }

  if (!user) {
    return <Login03 />;
  }

  const profileSlug = profile?.user_link || user.email?.split("@")[0] || "";

  return (
    <div className={`${mode === "dark" ? "dark" : ""}`}>
      <div className="flex flex-col h-full">
        <div className="flex justify-between items-center px-6 py-3 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 shadow-sm">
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
            <h1 className="text-[18px] font-semibold tracking-[-0.015em] text-ink-primary">
              {APP_META.name}
            </h1>
          </Link>
          <div className="flex items-center gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                {profile?.profile_picture ? (
                  <div className="relative">
                    <Image
                      src={profile.profile_picture}
                      alt="user profile"
                      width={40}
                      height={40}
                      className="rounded-full aspect-square cursor-pointer border-2 border-gray-200 dark:border-gray-700 hover:border-blue-500 dark:hover:border-blue-400 transition-colors"
                    />
                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-900"></div>
                  </div>
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 cursor-pointer border-2 border-gray-300 dark:border-gray-600 hover:border-blue-500 dark:hover:border-blue-400 transition-colors"></div>
                )}
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56 mt-2 p-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                <DropdownMenuLabel className="px-2 py-1.5">
                  <p className="font-medium text-gray-900 dark:text-gray-100">
                    {profile?.username || profileSlug}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="my-1 border-gray-200 dark:border-gray-700" />
                <DropdownMenuGroup>
                  {profileSlug ? (
                    <Link href={`/${profileSlug}`}>
                      <DropdownMenuItem className="px-2 py-1.5 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
                        <UserIcon className="mr-2 h-4 w-4 text-gray-500 dark:text-gray-400" />
                        <span className="text-gray-700 dark:text-gray-300">Profile</span>
                      </DropdownMenuItem>
                    </Link>
                  ) : (
                    <DropdownMenuItem className="px-2 py-1.5 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
                      <UserIcon className="mr-2 h-4 w-4 text-gray-500 dark:text-gray-400" />
                      <span className="text-gray-700 dark:text-gray-300">Profile</span>
                    </DropdownMenuItem>
                  )}
                  <Link href="/messages">
                    <DropdownMenuItem className="px-2 py-1.5 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors flex items-center justify-between">
                      <span className="flex items-center">
                        <MessageCircleMore className="mr-2 h-4 w-4 text-gray-500 dark:text-gray-400" />
                        <span className="text-gray-700 dark:text-gray-300">Messages</span>
                      </span>
                      {totalUnread > 0 && (
                        <span className="ml-2 px-1.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-semibold">
                          {totalUnread > 99 ? "99+" : totalUnread}
                        </span>
                      )}
                    </DropdownMenuItem>
                  </Link>
                  <DropdownMenuItem
                    onClick={toggleMode}
                    className="px-2 py-1.5 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  >
                    {mode === "light" ? (
                      <>
                        <Moon className="mr-2 h-4 w-4 text-gray-500 dark:text-gray-400" />
                        <span className="text-gray-700 dark:text-gray-300">Dark Mode</span>
                      </>
                    ) : (
                      <>
                        <Sun className="mr-2 h-4 w-4 text-amber-500" />
                        <span className="text-gray-700 dark:text-gray-300">Light Mode</span>
                      </>
                    )}
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator className="my-1 border-gray-200 dark:border-gray-700" />
                <DropdownMenuItem
                  onClick={logOut}
                  className="px-2 py-1.5 cursor-pointer hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                >
                  <LogOut className="mr-2 h-4 w-4 text-red-500 dark:text-red-400" />
                  <span className="text-red-600 dark:text-red-400">Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </div>
  );
}
