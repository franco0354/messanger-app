import { NextRequest, NextResponse } from "next/server";
import {
  requireAuth,
  requireParticipant,
} from "@/lib/messenger/server-helpers";
import { reactionSchema, uuidSchema } from "@/lib/messenger/validation";
import { checkRateLimit } from "@/lib/messenger/rate-limit";

interface RouteParams {
  params: Promise<{ messageId: string }>;
}

export async function POST(request: NextRequest, { params }: RouteParams) {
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

  const parsed = reactionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { supabase, user } = auth.ctx;

  const rate = checkRateLimit(`reaction:${user.id}`, 60, 10_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many reactions. Please slow down." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  const { data: msg } = await supabase
    .from("messages")
    .select("id, conversation_id, deleted_at")
    .eq("id", messageId)
    .maybeSingle();

  if (!msg || msg.deleted_at) {
    return NextResponse.json({ error: "Message not found" }, { status: 404 });
  }

  const isMember = await requireParticipant(
    supabase,
    msg.conversation_id,
    user.id
  );
  if (!isMember) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Toggle reaction: remove if already exists, else insert
  const { data: existing } = await supabase
    .from("message_reactions")
    .select("id")
    .eq("message_id", messageId)
    .eq("user_id", user.id)
    .eq("emoji", parsed.data.emoji)
    .maybeSingle();

  if (existing) {
    const { error: delError } = await supabase
      .from("message_reactions")
      .delete()
      .eq("id", existing.id)
      .eq("user_id", user.id);

    if (delError) {
      return NextResponse.json(
        { error: "Failed to remove reaction" },
        { status: 500 }
      );
    }

    return NextResponse.json({ action: "removed", id: existing.id });
  }

  const { data: inserted, error: insError } = await supabase
    .from("message_reactions")
    .insert({
      message_id: messageId,
      user_id: user.id,
      emoji: parsed.data.emoji,
    })
    .select("*")
    .single();

  if (insError || !inserted) {
    return NextResponse.json(
      { error: "Failed to add reaction" },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { action: "added", reaction: inserted },
    { status: 201 }
  );
}
