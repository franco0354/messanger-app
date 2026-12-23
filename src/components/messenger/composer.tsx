"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import {
  ArrowUp,
  FileText,
  Film,
  Image as ImageIcon,
  Loader2,
  Mic,
  Paperclip,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type {
  ReplyPreview,
  UploadedAttachmentPayload,
} from "@/lib/messenger/types";
import {
  getAttachmentCategory,
  MAX_ATTACHMENTS_PER_MESSAGE,
  MAX_FILE_SIZE_BYTES,
  MAX_MESSAGE_LENGTH,
} from "@/lib/messenger/validation";
import { formatFileSize } from "@/lib/messenger/format";
import { triggerHaptic } from "@/lib/messenger/haptics";
import { EmojiPicker } from "./emoji-picker";
import { cn } from "@/lib/utils";

interface PendingUpload {
  id: string;
  file: File;
  progress: number;
  status: "uploading" | "done" | "error";
  uploaded?: UploadedAttachmentPayload;
  previewUrl?: string;
}

export interface ComposerProps {
  conversationId: string;
  replyTo: ReplyPreview | null;
  onCancelReply: () => void;
  onSend: (payload: {
    content: string | null;
    replyTo: ReplyPreview | null;
    attachments: UploadedAttachmentPayload[];
  }) => Promise<void> | void;
  onSendVoiceNote?: (durationSeconds: number) => Promise<void> | void;
  onTyping?: (isTyping: boolean) => void;
  uploadMode?: "server" | "local";
  disabled?: boolean;
}

function formatRecTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/**
 * Glassmorphic pill-shaped Composer with Attach, Emoji, and a primary circular
 * button that smoothly morphs from Mic to Send when text/attachments are entered.
 */
export function Composer({
  conversationId,
  replyTo,
  onCancelReply,
  onSend,
  onSendVoiceNote,
  onTyping,
  uploadMode = "server",
  disabled = false,
}: ComposerProps) {
  const [content, setContent] = useState("");
  const [uploads, setUploads] = useState<PendingUpload[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Auto-grow textarea height smoothly up to 144px
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [content]);

  useEffect(() => {
    if (replyTo) {
      textareaRef.current?.focus();
    }
  }, [replyTo]);

  // Reset voice recording on conversation switch
  useEffect(() => {
    if (recTimerRef.current) {
      clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    setIsRecording(false);
    setRecordingSeconds(0);
  }, [conversationId]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (recTimerRef.current) clearInterval(recTimerRef.current);
    };
  }, []);

  const uploadSingleFile = useCallback(
    (file: File, uploadId: string, previewUrl?: string) => {
      if (uploadMode === "local") {
        const category = getAttachmentCategory(file.type) ?? "file";
        const url = previewUrl || URL.createObjectURL(file);
        setUploads((prev) =>
          prev.map((u) =>
            u.id === uploadId
              ? {
                  ...u,
                  progress: 100,
                  status: "done",
                  uploaded: {
                    storage_path: `local/${file.name}`,
                    url,
                    type: category,
                    mime_type: file.type || "application/octet-stream",
                    file_name: file.name,
                    file_size: file.size,
                  },
                }
              : u
          )
        );
        return;
      }

      const formData = new FormData();
      formData.append("conversationId", conversationId);
      formData.append("file", file);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/attachments/upload");

      xhr.upload.onprogress = (event) => {
        if (!event.lengthComputable) return;
        const pct = Math.round((event.loaded / event.total) * 100);
        setUploads((prev) =>
          prev.map((u) => (u.id === uploadId ? { ...u, progress: pct } : u))
        );
      };

      xhr.onload = () => {
        try {
          const json = JSON.parse(xhr.responseText);
          if (xhr.status >= 200 && xhr.status < 300 && json.attachment) {
            setUploads((prev) =>
              prev.map((u) =>
                u.id === uploadId
                  ? {
                      ...u,
                      progress: 100,
                      status: "done",
                      uploaded: json.attachment as UploadedAttachmentPayload,
                    }
                  : u
              )
            );
          } else {
            toast.error(json.error || `Failed to upload ${file.name}`);
            setUploads((prev) =>
              prev.map((u) =>
                u.id === uploadId ? { ...u, status: "error" } : u
              )
            );
          }
        } catch {
          toast.error(`Failed to upload ${file.name}`);
          setUploads((prev) =>
            prev.map((u) => (u.id === uploadId ? { ...u, status: "error" } : u))
          );
        }
      };

      xhr.onerror = () => {
        toast.error(`Network error uploading ${file.name}`);
        setUploads((prev) =>
          prev.map((u) => (u.id === uploadId ? { ...u, status: "error" } : u))
        );
      };

      xhr.send(formData);
    },
    [conversationId, uploadMode]
  );

  const handleFiles = useCallback(
    (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      const availableSlots = MAX_ATTACHMENTS_PER_MESSAGE - uploads.length;
      if (availableSlots <= 0) {
        toast.error(`Maximum ${MAX_ATTACHMENTS_PER_MESSAGE} attachments per message`);
        return;
      }

      const accepted = files.slice(0, availableSlots);
      for (const file of accepted) {
        if (file.size > MAX_FILE_SIZE_BYTES) {
          toast.error(`${file.name} exceeds the 25 MB limit`);
          continue;
        }
        const category = getAttachmentCategory(file.type);
        if (!category) {
          toast.error(`Unsupported file type: ${file.name}`);
          continue;
        }

        const id = `up-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const previewUrl =
          category === "image" ? URL.createObjectURL(file) : undefined;

        setUploads((prev) => [
          ...prev,
          { id, file, progress: 0, status: "uploading", previewUrl },
        ]);
        uploadSingleFile(file, id, previewUrl);
      }
    },
    [uploads.length, uploadSingleFile]
  );

  const removeUpload = (id: string) => {
    setUploads((prev) => {
      const target = prev.find((u) => u.id === id);
      if (target?.previewUrl && uploadMode === "server") {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((u) => u.id !== id);
    });
  };

  const hasUploading = uploads.some((u) => u.status === "uploading");
  const readyAttachments = uploads
    .filter((u) => u.status === "done" && u.uploaded)
    .map((u) => u.uploaded!);
  const hasDraft = content.trim().length > 0 || readyAttachments.length > 0;
  const canSend = !disabled && !hasUploading && hasDraft;

  const handleSubmit = async () => {
    if (!canSend) return;
    triggerHaptic(8);

    const text = content.trim() || null;
    const attachmentsToSend = [...readyAttachments];
    const replySnapshot = replyTo;

    setContent("");
    if (uploadMode === "server") {
      uploads.forEach((u) => {
        if (u.previewUrl) URL.revokeObjectURL(u.previewUrl);
      });
    }
    setUploads([]);
    onCancelReply();
    onTyping?.(false);

    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    await onSend({
      content: text,
      replyTo: replySnapshot,
      attachments: attachmentsToSend,
    });
  };

  const handleInsertEmoji = (emoji: string) => {
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => prev + emoji);
      return;
    }
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const next = content.slice(0, start) + emoji + content.slice(end);
    if (next.length <= MAX_MESSAGE_LENGTH) {
      setContent(next);
      requestAnimationFrame(() => {
        el.focus();
        const cursor = start + emoji.length;
        el.setSelectionRange(cursor, cursor);
      });
    }
  };

  const startVoiceRecording = () => {
    if (disabled) return;
    triggerHaptic(12);
    setIsRecording(true);
    setRecordingSeconds(0);
    recTimerRef.current = setInterval(() => {
      setRecordingSeconds((s) => s + 1);
    }, 1000);
  };

  const cancelVoiceRecording = () => {
    triggerHaptic(6);
    if (recTimerRef.current) {
      clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  const finishVoiceRecording = async () => {
    const duration = Math.max(1, recordingSeconds);
    cancelVoiceRecording();
    triggerHaptic(10);
    if (onSendVoiceNote) {
      await onSendVoiceNote(duration);
    } else {
      toast.info("Voice notes will be saved when audio storage is enabled.");
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleChange = (value: string) => {
    if (value.length > MAX_MESSAGE_LENGTH) return;
    setContent(value);

    if (value.trim().length > 0) {
      onTyping?.(true);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        onTyping?.(false);
      }, 2500);
    } else {
      onTyping?.(false);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.files;
    if (items && items.length > 0) {
      e.preventDefault();
      handleFiles(items);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer?.files?.length) {
      handleFiles(e.dataTransfer.files);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative glass-surface border-t border-hairline px-3 sm:px-5 py-3 shrink-0"
    >
      {/* Drag-and-drop overlay */}
      {isDragging ? (
        <div className="absolute inset-2 z-20 bg-brand-soft/95 backdrop-blur-sm border border-dashed border-brand rounded-[16px] flex items-center justify-center gap-2 text-brand-text font-semibold text-[14px] pointer-events-none">
          <Upload className="w-4 h-4" strokeWidth={1.5} />
          Drop files to attach
        </div>
      ) : null}

      <div className="max-w-3xl mx-auto">
        {/* Reply preview bar */}
        {replyTo ? (
          <div className="mb-2 flex items-center justify-between gap-2 px-3 py-2 rounded-[12px] bg-surface-subtle border-l-2 border-brand text-[12px] animate-msg-in">
            <div className="min-w-0">
              <p className="font-semibold text-ink-primary truncate">
                Replying to {replyTo.sender_name}
              </p>
              <p className="text-ink-secondary truncate mt-0.5">
                {replyTo.deleted_at
                  ? "Message deleted"
                  : replyTo.content || "Attachment"}
              </p>
            </div>
            <button
              type="button"
              aria-label="Cancel reply"
              onClick={onCancelReply}
              className="flex h-8 w-8 items-center justify-center rounded-full text-ink-secondary hover:text-ink-primary hover:bg-surface-hover shrink-0 transition-colors"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        ) : null}

        {/* Pending attachment chips */}
        {uploads.length > 0 ? (
          <div className="mb-2.5 flex flex-wrap gap-2">
            {uploads.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-[12px] border border-hairline bg-surface text-[12px] max-w-[220px]"
              >
                {item.previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="w-8 h-8 rounded-[8px] object-cover shrink-0"
                  />
                ) : item.file.type.startsWith("video/") ? (
                  <Film className="w-4 h-4 text-brand-text shrink-0" strokeWidth={1.5} />
                ) : item.file.type.startsWith("image/") ? (
                  <ImageIcon className="w-4 h-4 text-brand-text shrink-0" strokeWidth={1.5} />
                ) : (
                  <FileText className="w-4 h-4 text-ink-secondary shrink-0" strokeWidth={1.5} />
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink-primary">
                    {item.file.name}
                  </p>
                  {item.status === "uploading" ? (
                    <div className="mt-1 h-1 w-full bg-surface-subtle rounded-full overflow-hidden">
                      <div
                        className="h-full bg-brand transition-all duration-150"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  ) : item.status === "error" ? (
                    <p className="text-[11px] text-danger">Upload failed</p>
                  ) : (
                    <p className="text-[11px] text-ink-secondary">
                      {formatFileSize(item.file.size)}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  aria-label={`Remove ${item.file.name}`}
                  onClick={() => removeUpload(item.id)}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-ink-tertiary hover:text-ink-primary hover:bg-surface-subtle shrink-0"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
            ))}
          </div>
        ) : null}

        {/* Pill Composer Row or Active Voice Recording Pill */}
        {isRecording ? (
          <div className="flex items-center justify-between gap-3 h-[48px] px-2 rounded-full bg-surface-subtle border border-hairline animate-msg-in">
            <button
              type="button"
              onClick={cancelVoiceRecording}
              aria-label="Cancel voice recording"
              className="flex h-10 w-10 items-center justify-center rounded-full text-ink-secondary hover:text-danger hover:bg-danger-soft transition-colors"
            >
              <Trash2 className="w-5 h-5" strokeWidth={1.5} />
            </button>

            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-danger animate-pulse" />
              <span className="text-[14px] font-semibold text-ink-primary tabular-nums">
                {formatRecTime(recordingSeconds)}
              </span>
              <span className="text-[14px] text-ink-secondary hidden sm:inline">
                Recording voice note…
              </span>
            </div>

            <button
              type="button"
              onClick={finishVoiceRecording}
              aria-label="Send voice note"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-brand hover:bg-brand-hover text-brand-foreground transition-transform duration-150 ease-out active:scale-95"
            >
              <ArrowUp className="w-5 h-5" strokeWidth={1.75} />
            </button>
          </div>
        ) : (
          <div className="flex items-end gap-2">
            {/* Pill Input Shell */}
            <div
              className={cn(
                "flex-1 flex items-end gap-1 rounded-[24px] bg-surface-subtle border border-transparent px-1.5 py-1",
                "transition-[background-color,border-color,box-shadow] duration-150 ease-out",
                "focus-within:bg-surface focus-within:border-hairline-strong focus-within:ring-2 focus-within:ring-brand/20"
              )}
            >
              <button
                type="button"
                aria-label="Attach files"
                disabled={disabled}
                onClick={() => fileInputRef.current?.click()}
                className="flex h-10 w-10 items-center justify-center rounded-full text-ink-secondary hover:text-ink-primary hover:bg-surface-hover transition-colors shrink-0 disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
              >
                <Paperclip className="w-5 h-5" strokeWidth={1.5} />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) handleFiles(e.target.files);
                  e.target.value = "";
                }}
              />

              <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => handleChange(e.target.value)}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                onBlur={() => onTyping?.(false)}
                disabled={disabled}
                rows={1}
                aria-label="Message input"
                placeholder="Message"
                className="flex-1 bg-transparent resize-none py-2 px-1 text-[16px] leading-[1.4] text-ink-primary placeholder:text-ink-tertiary focus:outline-none max-h-36 calm-scroll"
              />

              <EmojiPicker
                variant="composer"
                align="end"
                disabled={disabled}
                onSelect={handleInsertEmoji}
              />
            </div>

            {/* Morphing Mic <-> Send Circular Button (44px tap target) */}
            <button
              type="button"
              disabled={disabled || hasUploading}
              onClick={hasDraft ? handleSubmit : startVoiceRecording}
              aria-label={
                hasUploading
                  ? "Uploading attachment"
                  : hasDraft
                  ? "Send message"
                  : "Record voice message"
              }
              className={cn(
                "relative flex h-[48px] w-[48px] items-center justify-center rounded-full shrink-0",
                "transition-all duration-200 ease-out active:scale-95 cursor-pointer",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
                "disabled:opacity-45",
                hasDraft
                  ? "bg-brand hover:bg-brand-hover text-brand-foreground"
                  : "bg-surface-subtle hover:bg-surface-hover text-ink-primary"
              )}
            >
              {hasUploading ? (
                <Loader2 className="w-5 h-5 animate-spin" strokeWidth={1.5} />
              ) : (
                <>
                  {/* Mic icon (visible when empty) */}
                  <span
                    aria-hidden={hasDraft}
                    className={cn(
                      "absolute inset-0 flex items-center justify-center transition-all duration-200 ease-out",
                      hasDraft
                        ? "opacity-0 scale-50 -rotate-45 pointer-events-none"
                        : "opacity-100 scale-100 rotate-0"
                    )}
                  >
                    <Mic className="w-5 h-5" strokeWidth={1.5} />
                  </span>
                  {/* Send icon (morphs in when text or attachment is ready) */}
                  <span
                    aria-hidden={!hasDraft}
                    className={cn(
                      "absolute inset-0 flex items-center justify-center transition-all duration-200 ease-out",
                      hasDraft
                        ? "opacity-100 scale-100 rotate-0"
                        : "opacity-0 scale-50 rotate-45 pointer-events-none"
                    )}
                  >
                    <ArrowUp className="w-5 h-5" strokeWidth={1.75} />
                  </span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
