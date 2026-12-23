import { z } from "zod";
import type { AttachmentType } from "./types";

export const MAX_MESSAGE_LENGTH = 4000;
export const MAX_ATTACHMENTS_PER_MESSAGE = 5;
export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
] as const;

export const ALLOWED_VIDEO_MIME_TYPES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
] as const;

export const ALLOWED_FILE_MIME_TYPES = [
  "application/pdf",
  "text/plain",
  "text/csv",
  "application/zip",
  "application/x-zip-compressed",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
] as const;

export const ALLOWED_MIME_TYPES: readonly string[] = [
  ...ALLOWED_IMAGE_MIME_TYPES,
  ...ALLOWED_VIDEO_MIME_TYPES,
  ...ALLOWED_FILE_MIME_TYPES,
];

export function getAttachmentCategory(mimeType: string): AttachmentType | null {
  if ((ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mimeType)) {
    return "image";
  }
  if ((ALLOWED_VIDEO_MIME_TYPES as readonly string[]).includes(mimeType)) {
    return "video";
  }
  if ((ALLOWED_FILE_MIME_TYPES as readonly string[]).includes(mimeType)) {
    return "file";
  }
  return null;
}

export const uuidSchema = z.string().uuid("Invalid identifier");

export const createConversationSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("dm"),
    targetUserId: uuidSchema,
  }),
  z.object({
    type: z.literal("group"),
    name: z
      .string()
      .trim()
      .min(1, "Group name is required")
      .max(80, "Group name must be 80 characters or fewer"),
    memberIds: z
      .array(uuidSchema)
      .min(1, "Select at least one member")
      .max(50, "Group cannot exceed 50 members"),
  }),
]);

export const updateConversationSchema = z
  .object({
    is_muted: z.boolean().optional(),
    is_pinned: z.boolean().optional(),
    is_archived: z.boolean().optional(),
    name: z.string().trim().min(1).max(80).optional(),
  })
  .refine(
    (v) =>
      v.is_muted !== undefined ||
      v.is_pinned !== undefined ||
      v.is_archived !== undefined ||
      v.name !== undefined,
    { message: "At least one field must be provided" }
  );

export const attachmentInputSchema = z.object({
  storage_path: z.string().min(1).max(512),
  url: z.string().url().max(2048),
  type: z.enum(["image", "video", "file"]),
  mime_type: z
    .string()
    .refine((m) => ALLOWED_MIME_TYPES.includes(m), "Unsupported file type"),
  file_name: z.string().min(1).max(255),
  file_size: z.number().int().min(0).max(MAX_FILE_SIZE_BYTES),
});

export const sendMessageSchema = z
  .object({
    content: z
      .string()
      .max(MAX_MESSAGE_LENGTH, `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters`)
      .nullable()
      .optional()
      .transform((val) => {
        if (val == null) return null;
        const trimmed = val.trim();
        return trimmed.length > 0 ? trimmed : null;
      }),
    reply_to_id: uuidSchema.nullable().optional(),
    attachments: z
      .array(attachmentInputSchema)
      .max(MAX_ATTACHMENTS_PER_MESSAGE, `Max ${MAX_ATTACHMENTS_PER_MESSAGE} attachments per message`)
      .optional()
      .default([]),
  })
  .refine((v) => Boolean(v.content) || v.attachments.length > 0, {
    message: "Message must have text content or at least one attachment",
  });

export const editMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Message cannot be empty")
    .max(MAX_MESSAGE_LENGTH, `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters`),
});

export const reactionSchema = z.object({
  emoji: z
    .string()
    .trim()
    .min(1, "Emoji is required")
    .max(32, "Invalid emoji"),
});

export const messagesQuerySchema = z.object({
  cursor: z.string().datetime({ offset: true }).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(30),
});

export const conversationsQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  archived: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});
