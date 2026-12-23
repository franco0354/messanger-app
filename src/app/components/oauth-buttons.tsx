"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

type OAuthProvider = "google" | "facebook";

interface OAuthButtonsProps {
  mode: "signin" | "signup";
  disabled?: boolean;
}

export function OAuthButtons({ mode, disabled = false }: OAuthButtonsProps) {
  const [activeProvider, setActiveProvider] = useState<OAuthProvider | null>(
    null
  );

  const handleOAuth = async (provider: OAuthProvider) => {
    const label = provider === "google" ? "Google" : "Facebook";
    try {
      setActiveProvider(provider);

      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseKey =
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (supabaseUrl && supabaseKey) {
        try {
          const res = await fetch(`${supabaseUrl}/auth/v1/settings`, {
            headers: { apikey: supabaseKey },
          });
          if (res.ok) {
            const settings = await res.json();
            if (settings?.external && settings.external[provider] === false) {
              toast.error(
                `${label} sign-in is not enabled yet. Enable ${label} in Supabase Dashboard → Authentication → Providers.`
              );
              return;
            }
          }
        } catch {
          // Fall through to normal OAuth redirect if settings pre-check fails
        }
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        toast.error(error.message);
      }
    } catch {
      toast.error(`Failed to continue with ${label}`);
    } finally {
      setActiveProvider(null);
    }
  };

  const isDisabled = disabled || activeProvider !== null;
  const dividerText = mode === "signup" ? "or sign up with" : "or continue with";

  return (
    <div className="space-y-4">
      <div className="relative flex items-center justify-center">
        <div className="absolute inset-x-0 border-t border-hairline" />
        <span className="relative bg-surface px-3 text-[12px] leading-[16px] text-ink-tertiary">
          {dividerText}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => handleOAuth("google")}
          disabled={isDisabled}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-surface border border-hairline-strong px-4 text-[14px] font-semibold text-ink-primary hover:bg-surface-subtle active:scale-[0.98] transition-all duration-150 ease-out cursor-pointer disabled:opacity-45 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
        >
          {activeProvider === "google" ? (
            <Loader2 className="w-4 h-4 animate-spin text-ink-secondary" strokeWidth={1.5} />
          ) : (
            <svg
              className="w-4 h-4 shrink-0"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 48 48"
              aria-hidden="true"
            >
              <path
                fill="#FFC107"
                d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"
              />
              <path
                fill="#FF3D00"
                d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"
              />
              <path
                fill="#4CAF50"
                d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"
              />
              <path
                fill="#1976D2"
                d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"
              />
            </svg>
          )}
          <span>Google</span>
        </button>

        <button
          type="button"
          onClick={() => handleOAuth("facebook")}
          disabled={isDisabled}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-surface border border-hairline-strong px-4 text-[14px] font-semibold text-ink-primary hover:bg-surface-subtle active:scale-[0.98] transition-all duration-150 ease-out cursor-pointer disabled:opacity-45 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
        >
          {activeProvider === "facebook" ? (
            <Loader2 className="w-4 h-4 animate-spin text-ink-secondary" strokeWidth={1.5} />
          ) : (
            <svg
              className="w-4 h-4 shrink-0"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 48 48"
              aria-hidden="true"
            >
              <path
                fill="#1877F2"
                d="M24 5A19 19 0 1 0 24 43A19 19 0 1 0 24 5Z"
              />
              <path
                fill="#fff"
                d="M26.572,29.036h4.917l0.772-4.995h-5.69v-2.73c0-2.075,0.678-3.915,2.619-3.915h3.119v-4.359c-0.548-0.074-1.707-0.236-3.897-0.236c-4.573,0-7.254,2.415-7.254,7.917v3.323h-4.701v4.995h4.701v13.729C22.089,42.905,23.032,43,24,43c0.875,0,1.729-0.08,2.572-0.194V29.036z"
              />
            </svg>
          )}
          <span>Facebook</span>
        </button>
      </div>
    </div>
  );
}
