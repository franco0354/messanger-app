"use client";

import { memo, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

const DEFAULT_WAVEFORM = [
  0.28, 0.55, 0.42, 0.85, 0.68, 0.95, 0.5, 0.36, 0.72, 0.9, 0.6, 0.45,
  0.82, 0.98, 0.64, 0.4, 0.76, 0.52, 0.88, 0.62, 0.38, 0.5, 0.34, 0.24,
];

export interface VoiceNotePlayerProps {
  src?: string;
  durationSeconds?: number;
  waveform?: number[];
  isOwn: boolean;
  label?: string;
}

function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Minimalist voice note player with interactive waveform scrubbing.
 * Plays native HTMLAudioElement when a real audio URL is provided, or smoothly
 * animates progress for mock/preview voice notes.
 */
function VoiceNotePlayerComponent({
  src,
  durationSeconds = 18,
  waveform,
  isOwn,
  label = "Voice message",
}: VoiceNotePlayerProps) {
  const bars = waveform && waveform.length > 0 ? waveform : DEFAULT_WAVEFORM;
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0..1
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const hasPlayableAudio = Boolean(src && !src.startsWith("mock://"));

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const stopPlayback = () => {
    setIsPlaying(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
  };

  const togglePlay = () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }

    if (hasPlayableAudio && src) {
      if (!audioRef.current) {
        const audio = new Audio(src);
        audio.ontimeupdate = () => {
          if (audio.duration > 0) {
            setProgress(audio.currentTime / audio.duration);
          }
        };
        audio.onended = () => {
          setIsPlaying(false);
          setProgress(0);
        };
        audioRef.current = audio;
      }
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {
          // Fallback to visual timer if browser blocks audio playback
          startSimulatedPlayback();
        });
      return;
    }

    startSimulatedPlayback();
  };

  const startSimulatedPlayback = () => {
    setIsPlaying(true);
    const stepMs = 80;
    const stepProgress = stepMs / (Math.max(durationSeconds, 1) * 1000);
    if (progress >= 0.99) setProgress(0);

    timerRef.current = setInterval(() => {
      setProgress((prev) => {
        const next = prev + stepProgress;
        if (next >= 1) {
          stopPlayback();
          return 0;
        }
        return next;
      });
    }, stepMs);
  };

  const handleSeek = (index: number) => {
    const nextProgress = (index + 1) / bars.length;
    setProgress(nextProgress);
    if (audioRef.current && audioRef.current.duration > 0) {
      audioRef.current.currentTime = nextProgress * audioRef.current.duration;
    }
  };

  const displaySeconds = isPlaying || progress > 0
    ? durationSeconds * progress
    : durationSeconds;

  return (
    <div
      className="flex items-center gap-3 min-w-[216px] max-w-[260px] py-0.5"
      aria-label={label}
    >
      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? "Pause voice message" : "Play voice message"}
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-full shrink-0 transition-transform duration-150 ease-out active:scale-95",
          "focus-visible:outline-none focus-visible:ring-2",
          isOwn
            ? "bg-white/20 hover:bg-white/30 text-white focus-visible:ring-white/70"
            : "bg-brand text-brand-foreground hover:bg-brand-hover focus-visible:ring-brand/60"
        )}
      >
        {isPlaying ? (
          <Pause className="w-4 h-4 fill-current" strokeWidth={1.5} />
        ) : (
          <Play className="w-4 h-4 fill-current translate-x-[1px]" strokeWidth={1.5} />
        )}
      </button>

      {/* Waveform scrubber */}
      <div
        className="flex items-center gap-[3px] flex-1 h-7"
        role="slider"
        aria-label="Voice note progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") setProgress((p) => Math.min(1, p + 0.1));
          if (e.key === "ArrowLeft") setProgress((p) => Math.max(0, p - 0.1));
        }}
      >
        {bars.map((amp, idx) => {
          const filled = idx / bars.length < progress;
          const heightPx = Math.max(4, Math.round(amp * 24));
          return (
            <button
              key={idx}
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              onClick={() => handleSeek(idx)}
              className="flex items-center justify-center h-full flex-1 cursor-pointer group"
            >
              <span
                style={{ height: `${heightPx}px` }}
                className={cn(
                  "w-[2.5px] rounded-full transition-colors duration-150",
                  isOwn
                    ? filled
                      ? "bg-white"
                      : "bg-white/40 group-hover:bg-white/65"
                    : filled
                    ? "bg-brand"
                    : "bg-ink-tertiary/45 group-hover:bg-ink-secondary/60"
                )}
              />
            </button>
          );
        })}
      </div>

      <span
        className={cn(
          "text-[12px] tabular-nums shrink-0 min-w-[30px] text-right",
          isOwn ? "text-white/85" : "text-ink-secondary"
        )}
      >
        {formatDuration(displaySeconds)}
      </span>
    </div>
  );
}

export const VoiceNotePlayer = memo(VoiceNotePlayerComponent);
