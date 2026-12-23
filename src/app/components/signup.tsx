"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, User } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { OAuthButtons } from "./oauth-buttons";

interface SignUpProps {
  onSwitchToLogin?: () => void;
}

export default function SignUp({ onSwitchToLogin }: SignUpProps) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const trimmedName = username.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 3) {
      toast.error("Name must be at least 3 characters");
      return;
    }
    if (!trimmedEmail.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    try {
      setIsLoading(true);
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            username: trimmedName,
          },
        },
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      if (data.session) {
        toast.success("Account created — welcome!");
      } else {
        toast.success("Check your email to confirm your account.");
        onSwitchToLogin?.();
      }
    } catch {
      toast.error("Failed to create account");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-5 animate-msg-in">
      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        {/* Display Name */}
        <div className="space-y-1.5">
          <label
            htmlFor="signup-username"
            className="block text-[12px] leading-[16px] font-semibold text-ink-secondary pl-0.5"
          >
            Display name
          </label>
          <div className="relative flex items-center">
            <User
              className="pointer-events-none absolute left-3.5 w-4 h-4 text-ink-tertiary"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <input
              id="signup-username"
              type="text"
              autoComplete="name"
              placeholder="Alex Rivera"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={isLoading}
              className="flex h-12 w-full rounded-[12px] bg-surface-subtle border border-transparent pl-10 pr-4 text-[16px] text-ink-primary placeholder:text-ink-tertiary transition-[background-color,border-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:bg-surface focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 disabled:opacity-50"
            />
          </div>
        </div>

        {/* Email */}
        <div className="space-y-1.5">
          <label
            htmlFor="signup-email"
            className="block text-[12px] leading-[16px] font-semibold text-ink-secondary pl-0.5"
          >
            Email
          </label>
          <div className="relative flex items-center">
            <Mail
              className="pointer-events-none absolute left-3.5 w-4 h-4 text-ink-tertiary"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              className="flex h-12 w-full rounded-[12px] bg-surface-subtle border border-transparent pl-10 pr-4 text-[16px] text-ink-primary placeholder:text-ink-tertiary transition-[background-color,border-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:bg-surface focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 disabled:opacity-50"
            />
          </div>
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <label
            htmlFor="signup-password"
            className="block text-[12px] leading-[16px] font-semibold text-ink-secondary pl-0.5"
          >
            Password
          </label>
          <div className="relative flex items-center">
            <Lock
              className="pointer-events-none absolute left-3.5 w-4 h-4 text-ink-tertiary"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="At least 6 characters"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              className="flex h-12 w-full rounded-[12px] bg-surface-subtle border border-transparent pl-10 pr-12 text-[16px] text-ink-primary placeholder:text-ink-tertiary transition-[background-color,border-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:bg-surface focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 disabled:opacity-50"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-1.5 flex h-9 w-9 items-center justify-center rounded-full text-ink-tertiary hover:text-ink-primary hover:bg-surface-hover transition-colors cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <Eye className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>

        {/* Confirm Password */}
        <div className="space-y-1.5">
          <label
            htmlFor="signup-confirm"
            className="block text-[12px] leading-[16px] font-semibold text-ink-secondary pl-0.5"
          >
            Confirm password
          </label>
          <div className="relative flex items-center">
            <Lock
              className="pointer-events-none absolute left-3.5 w-4 h-4 text-ink-tertiary"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <input
              id="signup-confirm"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Repeat password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isLoading}
              className="flex h-12 w-full rounded-[12px] bg-surface-subtle border border-transparent pl-10 pr-4 text-[16px] text-ink-primary placeholder:text-ink-tertiary transition-[background-color,border-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:bg-surface focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 disabled:opacity-50"
            />
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={isLoading}
          className="group w-full mt-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
              Creating account…
            </>
          ) : (
            <>
              Create account
              <ArrowRight
                className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                strokeWidth={1.75}
              />
            </>
          )}
        </Button>
      </form>

      <OAuthButtons mode="signup" disabled={isLoading} />
    </div>
  );
}
