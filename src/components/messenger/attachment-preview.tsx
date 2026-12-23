"use client";

import { useState } from "react";
import { Download, FileText, X } from "lucide-react";
import type { MessageAttachment } from "@/lib/messenger/types";
import { formatFileSize } from "@/lib/messenger/format";
import { cn } from "@/lib/utils";
import { VoiceNotePlayer } from "./voice-note-player";

interface AttachmentPreviewProps {
  attachments: MessageAttachment[];
  isOwn: boolean;
  hasText?: boolean;
}

export function AttachmentPreview({
  attachments,
  isOwn,
  hasText = false,
}: AttachmentPreviewProps) {
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [lightboxName, setLightboxName] = useState<string>("");

  if (attachments.length === 0) return null;

  return (
    <>
      <div className={cn("flex flex-col gap-2", hasText ? "mt-2" : "")}>
        {attachments.map((att) => {
          if (att.type === "audio") {
            return (
              <VoiceNotePlayer
                key={att.id}
                src={att.url}
                durationSeconds={att.duration_seconds ?? 18}
                waveform={att.waveform}
                isOwn={isOwn}
                label={att.file_name || "Voice message"}
              />
            );
          }

          if (att.type === "image") {
            return (
              <button
                key={att.id}
                type="button"
                onClick={() => {
                  setLightboxUrl(att.url);
                  setLightboxName(att.file_name);
                }}
                aria-label={`View image ${att.file_name}`}
                className="group relative block overflow-hidden rounded-[14px] max-w-[260px] sm:max-w-[300px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 cursor-pointer"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={att.url}
                  alt={att.file_name}
                  loading="lazy"
                  className="max-h-64 w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.02] bg-surface-subtle"
                />
              </button>
            );
          }

          if (att.type === "video") {
            return (
              <div
                key={att.id}
                className="overflow-hidden rounded-[14px] max-w-[260px] sm:max-w-[300px] bg-black"
              >
                <video
                  src={att.url}
                  controls
                  preload="metadata"
                  className="max-h-64 w-full"
                />
              </div>
            );
          }

          // Document / File card (12px radius, calm hairline)
          const isMockLink = att.url.startsWith("mock://");
          return (
            <a
              key={att.id}
              href={isMockLink ? undefined : att.url}
              target={isMockLink ? undefined : "_blank"}
              rel={isMockLink ? undefined : "noopener noreferrer"}
              download={isMockLink ? undefined : att.file_name}
              onClick={isMockLink ? (e) => e.preventDefault() : undefined}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-[12px] transition-colors duration-150 max-w-[260px]",
                isOwn
                  ? "bg-white/15 hover:bg-white/22 text-white"
                  : "bg-surface hover:bg-surface-hover text-ink-primary border border-hairline"
              )}
            >
              <div
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-[10px] shrink-0",
                  isOwn
                    ? "bg-white/18 text-white"
                    : "bg-brand-soft text-brand-text"
                )}
              >
                <FileText className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] leading-[18px] font-semibold truncate">
                  {att.file_name}
                </p>
                <p
                  className={cn(
                    "text-[12px] leading-[16px] mt-0.5",
                    isOwn ? "text-white/75" : "text-ink-secondary"
                  )}
                >
                  {formatFileSize(att.file_size)}
                </p>
              </div>
              <Download
                className={cn(
                  "w-4 h-4 shrink-0",
                  isOwn ? "text-white/80" : "text-ink-tertiary"
                )}
                strokeWidth={1.5}
              />
            </a>
          );
        })}
      </div>

      {/* Minimal Image Lightbox */}
      {lightboxUrl ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Image preview: ${lightboxName}`}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-fast"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            aria-label="Close image preview"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/12 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxUrl}
            alt={lightboxName}
            className="max-h-[85vh] max-w-[92vw] rounded-[12px] object-contain shadow-sheet animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      ) : null}
    </>
  );
}
