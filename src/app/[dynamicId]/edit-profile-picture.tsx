"use client";
import { useState, useEffect } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FiCamera, FiUpload } from "react-icons/fi";
import { Pen } from "lucide-react";
import { toast } from "sonner";

export default function EditProfilePicture() {
  const [loading, setLoading] = useState(false);
  const [editProfilePicture, setEditProfilePicture] = useState<File | null>(null);
  const [user, setUser] = useState<User | null>(null);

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

  const handleUpdateProfile = async () => {
    if (!editProfilePicture) {
      toast.error("Please select a picture to update");
      return;
    }
    if (!user) return;

    const ALLOWED_AVATAR_TYPES = new Set([
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ]);
    const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB

    if (!ALLOWED_AVATAR_TYPES.has(editProfilePicture.type)) {
      toast.error("Please upload a JPG, PNG, WebP, or GIF image");
      return;
    }
    if (editProfilePicture.size <= 0 || editProfilePicture.size > MAX_AVATAR_BYTES) {
      toast.error("Profile picture must be under 5 MB");
      return;
    }

    setLoading(true);
    try {
      const safeName =
        editProfilePicture.name
          .replace(/\.\.+/g, ".")
          .replace(/[^a-zA-Z0-9._-]/g, "_")
          .replace(/^[._]+/, "")
          .slice(0, 80) || "avatar.png";
      const filePath = `${user.id}/avatar_${Date.now()}_${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("media")
        .upload(filePath, editProfilePicture, {
          contentType: editProfilePicture.type,
          upsert: true,
        });

      if (uploadError) {
        toast.error(`Failed to upload picture: ${uploadError.message}`);
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("media").getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ profile_picture: publicUrl })
        .eq("id", user.id);

      if (updateError) {
        toast.error(`Failed to update profile: ${updateError.message}`);
        return;
      }

      toast.success("Profile picture updated successfully");
    } catch (error) {
      toast.error(`Failed to update profile picture: ${error}`);
    } finally {
      setLoading(false);
      setEditProfilePicture(null);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <div className="bg-gray-300 dark:bg-slate-700 pointer-cursor rounded-full w-7 h-7 flex justify-center place-items-center absolute -mt-5 right-2 p-1">
          <button className="cursor-pointer">
            <FiCamera />
          </button>
        </div>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-gray-900 dark:text-white">
            Edit Picture
          </DialogTitle>
          <DialogDescription className="text-gray-600 dark:text-gray-400">
            Make changes to your Picture here. Click save when you&apos;re done.
          </DialogDescription>
        </DialogHeader>

        {editProfilePicture == null ? (
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-500">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setEditProfilePicture(e.target.files?.[0] || null)}
              />
              <div className="w-full bg-gray-200 dark:bg-slate-900 shadow cursor-pointer flex justify-center place-items-center lg:h-64 h-32">
                <div>
                  <div className="flex justify-center">
                    <FiUpload size={32} />
                  </div>
                  Upload Profile Picture
                </div>
              </div>
            </label>
          </div>
        ) : (
          <div className="relative">
            <div>
              <label className="absolute flex justify-center mt-1 ml-1 cursor-pointer backdrop-blur place-items-center bg-slate-400/20 p-1 h-10 w-10 rounded-full">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setEditProfilePicture(e.target.files?.[0] || null)}
                />
                <Pen width={32} className="text-gray-900" />
              </label>
            </div>
            {editProfilePicture && (
              <Image
                width={250}
                height={250}
                src={URL.createObjectURL(editProfilePicture)}
                className="w-full"
                alt="Profile Picture"
              />
            )}
          </div>
        )}

        <Button
          onClick={handleUpdateProfile}
          className="w-full px-4 py-2 mt-4 cursor-pointer bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all duration-200 font-medium dark:bg-blue-600 dark:hover:bg-blue-700"
          disabled={loading}
        >
          Save Changes
        </Button>
      </DialogContent>
    </Dialog>
  );
}
