"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { Camera, Loader2, Pencil, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { BottomSheet } from "@/components/ui/bottom-sheet";

const ALLOWED_AVATAR_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB

export default function EditProfilePicture() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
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

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const handleSelectFile = (file: File | null) => {
    if (!file) return;
    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      toast.error("Please choose a JPG, PNG, WebP, or GIF image");
      return;
    }
    if (file.size <= 0 || file.size > MAX_AVATAR_BYTES) {
      toast.error("Profile picture must be under 5 MB");
      return;
    }
    setSelectedFile(file);
  };

  const handleUpdateProfile = async () => {
    if (!selectedFile) {
      toast.error("Please select a picture first");
      return;
    }
    if (!user) return;

    setLoading(true);
    try {
      const safeName =
        selectedFile.name
          .replace(/\.\.+/g, ".")
          .replace(/[^a-zA-Z0-9._-]/g, "_")
          .replace(/^[._]+/, "")
          .slice(0, 80) || "avatar.png";
      const filePath = `${user.id}/avatar_${Date.now()}_${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("media")
        .upload(filePath, selectedFile, {
          contentType: selectedFile.type,
          upsert: true,
        });

      if (uploadError) {
        toast.error("Failed to upload picture");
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
        toast.error("Failed to update profile picture");
        return;
      }

      toast.success("Profile picture updated");
      setSelectedFile(null);
      setOpen(false);
    } catch {
      toast.error("Failed to update profile picture");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Change profile photo"
        className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-surface border border-hairline-strong shadow-subtle text-ink-primary hover:bg-surface-subtle active:scale-95 transition-all cursor-pointer"
      >
        <Camera className="w-4 h-4" strokeWidth={1.5} />
      </button>

      <BottomSheet
        open={open}
        onClose={() => {
          setOpen(false);
          setSelectedFile(null);
        }}
        title="Profile photo"
        description="JPG, PNG, WebP, or GIF up to 5 MB"
      >
        <div className="space-y-4">
          {!previewUrl ? (
            <label className="flex flex-col items-center justify-center gap-2 h-44 w-full rounded-[16px] border border-dashed border-hairline-strong bg-surface-subtle hover:bg-surface-hover transition-colors cursor-pointer text-ink-secondary">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(e) => handleSelectFile(e.target.files?.[0] || null)}
              />
              <Upload className="w-6 h-6 text-brand-text" strokeWidth={1.5} />
              <span className="text-[14px] font-semibold text-ink-primary">
                Choose a photo
              </span>
              <span className="text-[12px] text-ink-secondary">
                Square images look best
              </span>
            </label>
          ) : (
            <div className="relative flex justify-center py-2">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="Selected profile preview"
                  className="w-40 h-40 rounded-full object-cover ring-1 ring-hairline"
                />
                <label className="absolute bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full bg-surface border border-hairline-strong shadow-float text-ink-primary hover:bg-surface-subtle cursor-pointer">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) =>
                      handleSelectFile(e.target.files?.[0] || null)
                    }
                  />
                  <Pencil className="w-4 h-4" strokeWidth={1.5} />
                </label>
              </div>
            </div>
          )}

          <Button
            type="button"
            variant="primary"
            onClick={handleUpdateProfile}
            disabled={loading || !selectedFile}
            className="w-full"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                Saving…
              </>
            ) : (
              "Save photo"
            )}
          </Button>
        </div>
      </BottomSheet>
    </>
  );
}
