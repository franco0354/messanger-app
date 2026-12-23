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
      { error: `Unsupported file type: ${file.type || "unknown"}` },
      { status: 400 }
    );
  }

  const safeName = file.name
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 120);
  const storagePath = `${conversationId}/${user.id}/${Date.now()}_${safeName}`;

  const buffer = await file.arrayBuffer();
  const { error: uploadError } = await supabase.storage
    .from("chat-attachments")
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: `Upload failed: ${uploadError.message}` },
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
