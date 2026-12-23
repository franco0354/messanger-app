"use client";
import { useState, useEffect, use } from "react";
import type { User } from "@supabase/supabase-js";
import Image from "next/image";
import { supabase, type Profile } from "@/lib/supabase";
import Nav from "../components/navbar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import EditProfilePictures from "./edit-profile-picture";
import { toast } from "sonner";

export default function UserProfile({ params }: { params: Promise<{ dynamicId: string }> }) {
  const resolvedParams = use(params);
  const [userData, setUserData] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isFriend, setIsFriend] = useState(false);
  const [editName, setEditName] = useState("");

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
        console.error("Error fetching user data:", fetchError);
        setError("Failed to load user data. Please try again later.");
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
    if (!editName.trim()) {
      toast.error("Please fill in all fields.");
      return;
    }
    if (!user) return;

    const { error: updateError } = await supabase
      .from("profiles")
      .update({ username: editName.trim() })
      .eq("id", user.id);

    if (updateError) {
      console.error("Error updating profile:", updateError);
      toast.error(updateError.message);
      return;
    }

    toast.success("Profile updated successfully!");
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
        toast.error(deleteError.message);
        return;
      }
      setIsFriend(false);
      toast.success("Friend removed");
    } else {
      const { error: insertError } = await supabase.from("friendships").insert({
        user_id: user.id,
        friend_id: userData.id,
      });

      if (insertError) {
        toast.error(insertError.message);
        return;
      }
      setIsFriend(true);
      toast.success("Friend added");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 dark:border-blue-400"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center dark:bg-gray-900">
        <div className="text-center">
          <p className="text-red-500 dark:text-red-400 text-lg mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all duration-200 dark:bg-blue-600 dark:hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!userData) {
    return (
      <div className="min-h-screen flex items-center justify-center dark:bg-gray-900">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-2">User Not Found</h1>
          <p className="text-gray-600 dark:text-gray-400">The requested user could not be found.</p>
        </div>
      </div>
    );
  }

  const isOwnProfile = userData.id === user?.id;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
      <Nav />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 space-y-6">
          <div className="flex items-center space-x-4">
            <div className="relative">
              {userData.profile_picture ? (
                <Image
                  src={userData.profile_picture}
                  alt="Profile"
                  width={80}
                  height={80}
                  className="rounded-full border-2 aspect-square border-slate-200 dark:border-slate-800"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-gray-200 dark:bg-gray-700 border-2 border-slate-200 dark:border-slate-800"></div>
              )}
              {isOwnProfile && <EditProfilePictures />}
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {userData.username || "Anonymous User"}
              </h2>
              <p className="text-gray-600 dark:text-gray-300">
                Rank: The feature is currently being developed.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
            {isOwnProfile ? (
              <Dialog>
                <DialogTrigger asChild>
                  <button className="w-full sm:w-auto px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all duration-200 font-medium dark:bg-blue-600 dark:hover:bg-blue-700">
                    Edit Profile
                  </button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px] bg-white dark:bg-gray-800">
                  <DialogHeader>
                    <DialogTitle className="text-2xl font-bold text-gray-900 dark:text-white">
                      Edit Profile
                    </DialogTitle>
                    <DialogDescription className="text-gray-600 dark:text-gray-400">
                      Make changes to your profile here. Click save when you&apos;re done.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="space-y-2">
                      <label htmlFor="name" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Username
                      </label>
                      <input
                        id="name"
                        type="text"
                        placeholder={userData.username || "Enter your username"}
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full px-3 py-2 border rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                  <button
                    onClick={handleUpdateProfile}
                    className="w-full sm:w-auto px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all duration-200 font-medium dark:bg-blue-600 dark:hover:bg-blue-700"
                  >
                    Save Changes
                  </button>
                </DialogContent>
              </Dialog>
            ) : (
              <button
                onClick={handleToggleFriend}
                className={`w-full sm:w-auto px-6 py-3 rounded-lg transition-all duration-200 font-medium ${
                  isFriend
                    ? "bg-red-500 text-white hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700"
                    : "bg-green-500 text-white hover:bg-green-600 dark:bg-green-600 dark:hover:bg-green-700"
                }`}
              >
                {isFriend ? "Remove Friend" : "Add Friend"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
