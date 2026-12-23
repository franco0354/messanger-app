import { NextRequest, NextResponse } from "next/server";
import {
  requireAuth,
  requireParticipant,
} from "@/lib/messenger/server-helpers";
import { editMessageSchema, uuidSchema } from "@/lib/messenger/validation";
import { checkRateLimit } from "@/lib/messenger/rate-limit";

interface RouteParams {
  params: Promise<{ messageId: string }>;
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { messageId } = await params;
  if (!uuidSchema.safeParse(messageId).success) {
    return NextResponse.json({ error: "Invalid message ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = editMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { supabase, user } = auth.ctx;

  const rate = checkRateLimit(`msg-mut:${user.id}`, 30, 10_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  const { data: existing, error: fetchError } = await supabase
    .from("messages")
    .select("id, conversation_id, sender_id, deleted_at")
    .eq("id", messageId)
    .maybeSingle();

  if (fetchError || !existing) {
    return NextResponse.json({ error: "Message not found" }, { status: 404 });
  }

  const isMember = await requireParticipant(
    supabase,
    existing.conversation_id,
    user.id
  );
  if (!isMember || existing.sender_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (existing.deleted_at) {
    return NextResponse.json(
      { error: "Cannot edit a deleted message" },
      { status: 400 }
    );
  }

  const editedAt = new Date().toISOString();
  const { data: updated, error: updateError } = await supabase
    .from("messages")
    .update({
      content: parsed.data.content,
      edited_at: editedAt,
    })
    .eq("id", messageId)
    .eq("sender_id", user.id)
    .select("id, content, edited_at")
    .single();

  if (updateError || !updated) {
    return NextResponse.json(
      { error: "Failed to edit message" },
      { status: 500 }
    );
  }

  return NextResponse.json({ message: updated });
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { messageId } = await params;
  if (!uuidSchema.safeParse(messageId).success) {
    return NextResponse.json({ error: "Invalid message ID" }, { status: 400 });
  }

  const { supabase, user } = auth.ctx;

  const rate = checkRateLimit(`msg-mut:${user.id}`, 30, 10_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  const { data: existing, error: fetchError } = await supabase
    .from("messages")
    .select("id, conversation_id, sender_id, deleted_at")
    .eq("id", messageId)
    .maybeSingle();

  if (fetchError || !existing) {
    return NextResponse.json({ error: "Message not found" }, { status: 404 });
  }

  const isMember = await requireParticipant(
    supabase,
    existing.conversation_id,
    user.id
  );
  if (!isMember || existing.sender_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const deletedAt = new Date().toISOString();
  const { error: updateError } = await supabase
    .from("messages")
    .update({
      content: null,
      deleted_at: deletedAt,
    })
    .eq("id", messageId)
    .eq("sender_id", user.id);

  if (updateError) {
    return NextResponse.json(
      { error: "Failed to delete message" },
      { status: 500 }
    );
  }

  return NextResponse.json({ id: messageId, deleted_at: deletedAt });
}
