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
  FileText,
  Film,
  Image as ImageIcon,
  Loader2,
  Paperclip,
  Send,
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

interface PendingUpload {
  id: string;
  file: File;
  progress: number;
  status: "uploading" | "done" | "error";
  uploaded?: UploadedAttachmentPayload;
  previewUrl?: string;
}

interface MessageComposerProps {
  conversationId: string;
  replyTo: ReplyPreview | null;
  onCancelReply: () => void;
  onSend: (payload: {
    content: string | null;
    replyTo: ReplyPreview | null;
    attachments: UploadedAttachmentPayload[];
  }) => Promise<void> | void;
  onTyping: (isTyping: boolean) => void;
  disabled?: boolean;
}

export function MessageComposer({
  conversationId,
  replyTo,
  onCancelReply,
  onSend,
  onTyping,
  disabled = false,
}: MessageComposerProps) {
  const [content, setContent] = useState("");
  const [uploads, setUploads] = useState<PendingUpload[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-grow textarea height
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [content]);

  // Focus textarea when replying
  useEffect(() => {
    if (replyTo) {
      textareaRef.current?.focus();
    }
  }, [replyTo]);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, []);

  const uploadSingleFile = useCallback(
    (file: File, uploadId: string) => {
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
    [conversationId]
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
        uploadSingleFile(file, id);
      }
    },
    [uploads.length, uploadSingleFile]
  );

  const removeUpload = (id: string) => {
    setUploads((prev) => {
      const target = prev.find((u) => u.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((u) => u.id !== id);
    });
  };

  const hasUploading = uploads.some((u) => u.status === "uploading");
  const readyAttachments = uploads
    .filter((u) => u.status === "done" && u.uploaded)
    .map((u) => u.uploaded!);
  const canSend =
    !disabled &&
    !hasUploading &&
    (content.trim().length > 0 || readyAttachments.length > 0);

  const handleSubmit = async () => {
    if (!canSend) return;

    const text = content.trim() || null;
    const attachmentsToSend = [...readyAttachments];
    const replySnapshot = replyTo;

    // Reset composer immediately for optimistic feel
    setContent("");
    uploads.forEach((u) => {
      if (u.previewUrl) URL.revokeObjectURL(u.previewUrl);
    });
    setUploads([]);
    onCancelReply();
    onTyping(false);

    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    await onSend({
      content: text,
      replyTo: replySnapshot,
      attachments: attachmentsToSend,
    });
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
      onTyping(true);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        onTyping(false);
      }, 2500);
    } else {
      onTyping(false);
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
      className="relative border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 sm:px-5 py-3"
    >
      {/* Drag-and-drop overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-20 bg-blue-50/95 dark:bg-blue-950/90 border-2 border-dashed border-blue-500 rounded-lg flex items-center justify-center gap-2 text-blue-700 dark:text-blue-200 font-medium text-sm pointer-events-none">
          <Upload className="w-5 h-5" />
          Drop files to attach (max 25 MB)
        </div>
      )}

      {/* Reply preview bar */}
      {replyTo && (
        <div className="mb-2 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border-l-2 border-blue-500 text-xs">
          <div className="min-w-0">
            <p className="font-semibold text-slate-700 dark:text-slate-200 truncate">
              Replying to {replyTo.sender_name}
            </p>
            <p className="text-slate-500 dark:text-slate-400 truncate">
              {replyTo.deleted_at
                ? "This message was deleted"
                : replyTo.content || "Attachment"}
            </p>
          </div>
          <button
            type="button"
            aria-label="Cancel reply"
            onClick={onCancelReply}
            className="p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pending / uploaded attachment chips */}
      {uploads.length > 0 && (
        <div className="mb-2.5 flex flex-wrap gap-2">
          {uploads.map((item) => (
            <div
              key={item.id}
              className="relative flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs max-w-[220px]"
            >
              {item.previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.previewUrl}
                  alt={item.file.name}
                  className="w-8 h-8 rounded-md object-cover shrink-0"
                />
              ) : item.file.type.startsWith("video/") ? (
                <Film className="w-5 h-5 text-blue-500 shrink-0" />
              ) : item.file.type.startsWith("image/") ? (
                <ImageIcon className="w-5 h-5 text-blue-500 shrink-0" />
              ) : (
                <FileText className="w-5 h-5 text-slate-500 shrink-0" />
              )}

              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-800 dark:text-slate-200">
                  {item.file.name}
                </p>
                {item.status === "uploading" ? (
                  <div className="mt-1 h-1.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 transition-all duration-150"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                ) : item.status === "error" ? (
                  <p className="text-[10px] text-red-500">Upload failed</p>
                ) : (
                  <p className="text-[10px] text-slate-500">
                    {formatFileSize(item.file.size)}
                  </p>
                )}
              </div>

              <button
                type="button"
                aria-label={`Remove ${item.file.name}`}
                onClick={() => removeUpload(item.id)}
                className="p-0.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Composer bar */}
      <div className="flex items-end gap-2 bg-slate-100/90 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl px-2.5 py-2 focus-within:ring-2 focus-within:ring-blue-500/40 focus-within:border-blue-500/60 transition-all">
        <button
          type="button"
          aria-label="Attach files"
          disabled={disabled}
          onClick={() => fileInputRef.current?.click()}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
        >
          <Paperclip className="w-5 h-5" />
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
          onBlur={() => onTyping(false)}
          disabled={disabled}
          rows={1}
          aria-label="Message input"
          placeholder="Write a message... (Shift+Enter for new line)"
          className="flex-1 bg-transparent resize-none py-2 px-1 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none max-h-40 leading-relaxed"
        />

        <button
          type="button"
          aria-label="Send message"
          onClick={handleSubmit}
          disabled={!canSend}
          className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 text-white disabled:text-slate-500 transition-colors shrink-0 shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          {hasUploading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </button>
      </div>
    </div>
  );
}
