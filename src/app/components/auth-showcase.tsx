"use client";

import { memo } from "react";
import {
  ArrowUp,
  CheckCheck,
  Mic,
  Paperclip,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

const MINI_WAVEFORM = [
  0.35, 0.72, 0.48, 0.92, 0.65, 0.85, 0.4, 0.58, 0.95, 0.7, 0.44, 0.78,
  0.62, 0.36, 0.52, 0.28,
];

/**
 * Living minimalist product preview shown on desktop alongside the auth card.
 * Uses the exact same visual tokens as the live app — calm, authentic, zero noise.
 */
function AuthShowcaseComponent() {
  return (
    <div className="relative flex flex-col justify-between h-full w-full max-w-[500px] mx-auto select-none">
      {/* Floating Interactive-Style Thread Preview */}
      <div className="relative my-auto py-8">
        {/* Subtle studio glow directly behind the preview window */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-6 rounded-full opacity-[0.11] dark:opacity-[0.16] blur-[72px]"
          style={{ background: "var(--accent-solid)" }}
        />

        {/* Top-right floating unread notification pill */}
        <div className="hidden xl:flex items-center gap-2.5 absolute -top-2 -right-5 z-20 px-3.5 py-2 rounded-full bg-surface border border-hairline shadow-float animate-float-slow">
          <Avatar name="Design Sync" size="xs" isGroup />
          <div className="leading-tight">
            <p className="text-[12px] font-semibold text-ink-primary">
              Design Sync
            </p>
            <p className="text-[11px] text-ink-secondary">
              Elena sent a photo · Now
            </p>
          </div>
          <Badge variant="accent">3</Badge>
        </div>

        {/* Main Floating Glass-Framed Chat Card */}
        <div className="relative z-10 rounded-[24px] bg-surface border border-hairline shadow-sheet overflow-hidden">
          {/* Mini Glass Thread Header */}
          <div className="flex items-center justify-between px-5 h-16 glass-panel border-b border-hairline">
            <div className="flex items-center gap-3">
              <Avatar name="Maya Chen" size="sm" isOnline showPresence />
              <div>
                <p className="text-[15px] leading-[18px] font-semibold text-ink-primary">
                  Maya Chen
                </p>
                <p className="text-[12px] leading-[16px] text-ink-secondary mt-0.5">
                  Active now
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-subtle text-[12px] text-ink-secondary">
              <span className="w-1.5 h-1.5 rounded-full bg-online" />
              Live sync
            </span>
          </div>

          {/* Mini Conversation Stream */}
          <div className="px-5 py-5 space-y-3 bg-canvas/70">
            <div className="flex justify-center pb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-surface-subtle text-[11px] text-ink-secondary">
                Today
              </span>
            </div>

            {/* Incoming text bubble */}
            <div className="flex items-end gap-2">
              <Avatar name="Maya Chen" size="xs" />
              <div className="max-w-[78%] rounded-[20px] rounded-bl-[6px] bg-bubble-in px-3.5 py-2.5 text-[14px] leading-[1.4] text-ink-primary">
                Morning! Are we still on for the coffee walk before standup?
              </div>
            </div>

            {/* Sent accent bubble with reaction & seen receipt */}
            <div className="flex flex-col items-end gap-1">
              <div className="max-w-[78%] rounded-[20px] rounded-br-[6px] bg-brand px-3.5 py-2.5 text-[14px] leading-[1.4] text-brand-foreground">
                Definitely — wrapping up one quick review and heading out.
              </div>
              <div className="flex items-center gap-1.5 pr-1">
                <span className="inline-flex items-center gap-1 px-2 h-5 rounded-full bg-surface border border-hairline text-[11px]">
                  ✨
                </span>
                <span className="text-[11px] text-ink-tertiary tabular-nums">
                  9:41 AM
                </span>
                <CheckCheck
                  className="w-3.5 h-3.5 text-brand-text"
                  strokeWidth={1.75}
                />
              </div>
            </div>

            {/* Incoming mini voice note preview */}
            <div className="flex items-end gap-2">
              <div className="w-7 shrink-0" />
              <div className="flex items-center gap-2.5 rounded-[20px] rounded-tl-[6px] rounded-bl-[6px] bg-bubble-in px-3 py-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-brand-foreground shrink-0">
                  <Mic className="w-3.5 h-3.5" strokeWidth={1.75} />
                </span>
                <div className="flex items-center gap-[3px] h-5">
                  {MINI_WAVEFORM.map((amp, i) => (
                    <span
                      key={i}
                      style={{ height: `${Math.max(4, Math.round(amp * 18))}px` }}
                      className={`w-[2.5px] rounded-full ${
                        i < 6 ? "bg-brand" : "bg-ink-tertiary/45"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[11px] text-ink-secondary tabular-nums pl-1">
                  0:14
                </span>
              </div>
            </div>

            {/* Animated typing bubble */}
            <div className="flex items-end gap-2 pt-0.5">
              <Avatar name="Maya Chen" size="xs" />
              <div className="inline-flex items-center gap-1.5 rounded-[20px] rounded-bl-[6px] bg-bubble-in px-3.5 py-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-ink-secondary animate-typing-dot [animation-delay:0ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-ink-secondary animate-typing-dot [animation-delay:160ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-ink-secondary animate-typing-dot [animation-delay:320ms]" />
              </div>
            </div>
          </div>

          {/* Mini Glass Composer */}
          <div className="flex items-center gap-2 px-4 py-3 glass-panel border-t border-hairline">
            <div className="flex-1 flex items-center gap-2 h-10 px-3 rounded-full bg-surface-subtle text-[13px] text-ink-tertiary">
              <Paperclip className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>Message Maya…</span>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-brand-foreground shrink-0">
              <ArrowUp className="w-4 h-4" strokeWidth={1.75} />
            </span>
          </div>
        </div>

        {/* Bottom-left floating trust badge */}
        <div className="hidden xl:flex items-center gap-2 absolute -bottom-2 -left-4 z-20 px-3.5 py-2 rounded-full bg-surface border border-hairline shadow-float animate-float-delayed">
          <ShieldCheck
            className="w-4 h-4 text-brand-text shrink-0"
            strokeWidth={1.5}
          />
          <span className="text-[12px] font-semibold text-ink-primary">
            Private &amp; instant delivery
          </span>
        </div>
      </div>

      {/* Editorial Copy & Restrained Capability Chips */}
      <div className="space-y-4 pt-2">
        <h2 className="text-[28px] leading-[34px] tracking-[-0.025em] font-semibold text-ink-primary">
          Messaging that stays out of your way.
        </h2>
        <p className="text-[14px] leading-[20px] text-ink-secondary max-w-[420px]">
          Designed for focus—clean threads, instant read receipts, voice notes,
          and adaptive light and dark themes that feel effortless on every device.
        </p>

        <div className="flex flex-wrap gap-2 pt-1">
          <span className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-surface border border-hairline text-[12px] font-semibold text-ink-secondary">
            <Zap className="w-3.5 h-3.5 text-brand-text" strokeWidth={1.5} />
            Real-time sync
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-surface border border-hairline text-[12px] font-semibold text-ink-secondary">
            <Mic className="w-3.5 h-3.5 text-brand-text" strokeWidth={1.5} />
            Voice &amp; media
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-surface border border-hairline text-[12px] font-semibold text-ink-secondary">
            <Sparkles className="w-3.5 h-3.5 text-brand-text" strokeWidth={1.5} />
            Adaptive themes
          </span>
        </div>
      </div>
    </div>
  );
}

export const AuthShowcase = memo(AuthShowcaseComponent);
