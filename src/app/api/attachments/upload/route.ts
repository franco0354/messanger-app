import { NextRequest, NextResponse } from "next/server";
import {
  requireAuth,
  requireParticipant,
} from "@/lib/messenger/server-helpers";
import {
  getAttachmentCategory,
  MAX_FILE_SIZE_BYTES,
  uuidSchema,
} from "@/lib/messenger/validation";
import { checkRateLimit } from "@/lib/messenger/rate-limit";

function startsWithBytes(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) return false;
  for (let i = 0; i < signature.length; i += 1) {
    if (bytes[offset + i] !== signature[i]) return false;
  }
  return true;
}

/**
 * Verifies actual file magic bytes against the claimed MIME type so renamed
 * HTML/SVG/executable files cannot masquerade as allowed images, videos, or docs.
 */
function matchesExpectedSignature(mimeType: string, buffer: ArrayBuffer): boolean {
  const bytes = new Uint8Array(buffer.slice(0, 64));
  if (bytes.length === 0) return false;

  switch (mimeType) {
    case "image/jpeg":
      return startsWithBytes(bytes, [0xff, 0xd8, 0xff]);
    case "image/png":
      return startsWithBytes(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case "image/gif":
      return (
        startsWithBytes(bytes, [0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) ||
        startsWithBytes(bytes, [0x47, 0x49, 0x46, 0x38, 0x39, 0x61])
      );
    case "image/webp":
      return (
        startsWithBytes(bytes, [0x52, 0x49, 0x46, 0x46], 0) &&
        startsWithBytes(bytes, [0x57, 0x45, 0x42, 0x50], 8)
      );
    case "video/mp4":
    case "video/quicktime":
      // ISO Base Media container has "ftyp" at offset 4
      return startsWithBytes(bytes, [0x66, 0x74, 0x79, 0x70], 4);
    case "video/webm":
      return startsWithBytes(bytes, [0x1a, 0x45, 0xdf, 0xa3]);
    case "application/pdf":
      return startsWithBytes(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
    case "application/zip":
    case "application/x-zip-compressed":
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    case "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
      return (
        startsWithBytes(bytes, [0x50, 0x4b, 0x03, 0x04]) ||
        startsWithBytes(bytes, [0x50, 0x4b, 0x05, 0x06])
      );
    case "application/msword":
    case "application/vnd.ms-excel":
      return startsWithBytes(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    case "text/plain":
    case "text/csv": {
      // Reject binary NUL bytes and obvious HTML/SVG script payloads
      const head = new Uint8Array(buffer.slice(0, 512));
      for (let i = 0; i < head.length; i += 1) {
        if (head[i] === 0) return false;
      }
      const preview = new TextDecoder("utf-8", { fatal: false })
        .decode(head)
        .trimStart()
        .toLowerCase();
      if (
        preview.startsWith("<!doctype html") ||
        preview.startsWith("<html") ||
        preview.startsWith("<svg") ||
        preview.startsWith("<script")
      ) {
        return false;
      }
      return true;
    }
    default:
      return false;
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth.ctx;

  const rate = checkRateLimit(`upload:${user.id}`, 20, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many uploads. Please wait a moment." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form" }, { status: 400 });
  }

  const conversationId = formData.get("conversationId");
  const file = formData.get("file");

  if (
    typeof conversationId !== "string" ||
    !uuidSchema.safeParse(conversationId).success
  ) {
    return NextResponse.json(
      { error: "Valid conversationId is required" },
      { status: 400 }
    );
  }

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "File is required" }, { status: 400 });
  }

  const isMember = await requireParticipant(supabase, conversationId, user.id);
  if (!isMember) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json(
      { error: "File size must be between 1 byte and 25 MB" },
      { status: 400 }
    );
  }

  const category = getAttachmentCategory(file.type);
  if (!category) {
    return NextResponse.json(
      { error: "Unsupported file type" },
      { status: 400 }
    );
  }

  const buffer = await file.arrayBuffer();
  if (!matchesExpectedSignature(file.type, buffer)) {
    return NextResponse.json(
      { error: "File contents do not match the declared file type" },
      { status: 400 }
    );
  }

  const safeName =
    file.name
      .replace(/\.\.+/g, ".")
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .replace(/^[._]+/, "")
      .slice(0, 120) || "attachment";
  const storagePath = `${conversationId}/${user.id}/${Date.now()}_${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from("chat-attachments")
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: "Failed to upload attachment" },
      { status: 500 }
    );
  }

  const { data: signed, error: signError } = await supabase.storage
    .from("chat-attachments")
    .createSignedUrl(storagePath, 3600);

  if (signError || !signed?.signedUrl) {
    return NextResponse.json(
      { error: "Failed to generate attachment URL" },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      attachment: {
        storage_path: storagePath,
        url: signed.signedUrl,
        type: category,
        mime_type: file.type,
        file_name: file.name.slice(0, 255),
        file_size: file.size,
      },
    },
    { status: 201 }
  );
}
