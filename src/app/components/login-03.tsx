"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Monitor,
  Moon,
  Sun,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { APP_META } from "@/lib/design-tokens";
import { useTheme } from "@/context/theme-context";
import { Button } from "@/components/ui/button";
import { BrandMark } from "./brand-mark";
import { AuthShowcase } from "./auth-showcase";
import { OAuthButtons } from "./oauth-buttons";
import SignUp from "./signup";
import { cn } from "@/lib/utils";

/**
 * Editorial Split Auth & Onboarding Screen:
 * - Left pane (desktop): subtle dot-grid backdrop + living floating messenger preview
 * - Right pane: elevated calm surface card with bespoke logo, segmented
 *   Sign in / Create account pill switcher, tactile inputs, and single accent CTA.
 */
export function Login03() {
  const { preference, cycleTheme } = useTheme();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSignIn = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      toast.error("Please enter both email and password");
      return;
    }

    try {
      setIsLoading(true);
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      if (data.user) {
        await supabase
          .from("profiles")
          .update({ is_online: true })
          .eq("id", data.user.id);
      }

      toast.success("Signed in");
    } catch {
      toast.error("Failed to sign in");
    } finally {
      setIsLoading(false);
    }
  };

  const themeLabel =
    preference === "system"
      ? "Theme: System (click for Light)"
      : preference === "light"
      ? "Theme: Light (click for Dark)"
      : "Theme: Dark (click for System)";

  return (
    <div className="relative min-h-dvh flex flex-col bg-canvas text-ink-primary overflow-hidden">
      {/* Subtle architectural dot grid fading softly across the canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-dot-grid opacity-55 dark:opacity-45 [mask-image:radial-gradient(ellipse_75%_65%_at_35%_45%,black_20%,transparent_100%)]"
      />

      {/* Minimal Top Bar */}
      <header className="relative z-20 flex items-center justify-between px-5 sm:px-8 lg:px-12 h-16 shrink-0">
        <Link href="/" className="inline-flex items-center gap-2.5 group">
          <BrandMark
            size="sm"
            className="transition-transform duration-200 ease-out group-hover:scale-[1.04]"
          />
          <span className="text-[16px] font-semibold tracking-[-0.015em] text-ink-primary">
            {APP_META.name}
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href="/preview"
            className="inline-flex items-center gap-1 h-9 px-3.5 rounded-full bg-surface border border-hairline text-[13px] font-semibold text-ink-secondary hover:text-ink-primary hover:border-hairline-strong transition-all shadow-subtle"
          >
            Preview UI
            <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </Link>

          <button
            type="button"
            onClick={cycleTheme}
            aria-label={themeLabel}
            title={themeLabel}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-surface border border-hairline text-ink-secondary hover:text-ink-primary hover:border-hairline-strong transition-all shadow-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 cursor-pointer"
          >
            {preference === "system" ? (
              <Monitor className="w-4 h-4" strokeWidth={1.5} />
            ) : preference === "dark" ? (
              <Moon className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <Sun className="w-4 h-4" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </header>

      {/* Main Split Composition (Desktop 2-col showcase + card; Mobile calm centered card) */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-5 sm:px-8 lg:px-12 py-6 lg:py-10">
        <div className="w-full max-w-[1120px] grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-16 items-center">
          {/* Left: Living Product Showcase (Desktop) */}
          <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-center">
            <AuthShowcase />
          </div>

          {/* Right: Tactile Elevated Auth Surface */}
          <div className="lg:col-span-6 xl:col-span-5 flex justify-center lg:justify-end">
            <div className="w-full max-w-[420px] rounded-[24px] bg-surface border border-hairline shadow-float p-6 sm:p-8 space-y-6">
              {/* Brand Logo + Heading */}
              <div className="flex flex-col items-center text-center">
                <BrandMark size="lg" className="mb-4" />
                <h1 className="text-[24px] sm:text-[28px] leading-[32px] tracking-[-0.025em] font-semibold text-ink-primary">
                  {mode === "signin" ? "Welcome back" : "Create your account"}
                </h1>
                <p className="text-[14px] leading-[20px] text-ink-secondary mt-1.5">
                  {mode === "signin"
                    ? APP_META.tagline
                    : "Start calm, real-time conversations in seconds."}
                </p>
              </div>

              {/* Segmented Sign In / Create Account Pill Switcher */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="relative grid grid-cols-2 p-1 rounded-full bg-surface-subtle border border-hairline"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-surface shadow-subtle transition-transform duration-200 ease-out",
                    mode === "signup" ? "translate-x-[calc(100%+4px)]" : "translate-x-0"
                  )}
                />
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "signin"}
                  onClick={() => setMode("signin")}
                  className={cn(
                    "relative z-10 h-9 rounded-full text-[14px] font-semibold transition-colors cursor-pointer",
                    mode === "signin"
                      ? "text-ink-primary"
                      : "text-ink-secondary hover:text-ink-primary"
                  )}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "signup"}
                  onClick={() => setMode("signup")}
                  className={cn(
                    "relative z-10 h-9 rounded-full text-[14px] font-semibold transition-colors cursor-pointer",
                    mode === "signup"
                      ? "text-ink-primary"
                      : "text-ink-secondary hover:text-ink-primary"
                  )}
                >
                  Create account
                </button>
              </div>

              {/* Form Content */}
              {mode === "signup" ? (
                <SignUp onSwitchToLogin={() => setMode("signin")} />
              ) : (
                <div className="space-y-5 animate-msg-in">
                  <form onSubmit={handleSignIn} className="space-y-4" noValidate>
                    {/* Email */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="login-email"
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
                          id="login-email"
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
                        htmlFor="login-password"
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
                          id="login-password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          placeholder="Enter your password"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          disabled={isLoading}
                          className="flex h-12 w-full rounded-[12px] bg-surface-subtle border border-transparent pl-10 pr-12 text-[16px] text-ink-primary placeholder:text-ink-tertiary transition-[background-color,border-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:bg-surface focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 disabled:opacity-50"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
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

                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      disabled={isLoading}
                      className="group w-full mt-2"
                    >
                      {isLoading ? (
                        <>
                          <Loader2
                            className="w-4 h-4 animate-spin"
                            strokeWidth={1.5}
                          />
                          Signing in…
                        </>
                      ) : (
                        <>
                          Continue
                          <ArrowRight
                            className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                            strokeWidth={1.75}
                          />
                        </>
                      )}
                    </Button>
                  </form>

                  <OAuthButtons mode="signin" disabled={isLoading} />
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 py-4 px-5 text-center text-[12px] text-ink-tertiary">
        {APP_META.name} · Private, real-time messaging
      </footer>
    </div>
  );
}
