import { NextRequest, NextResponse } from "next/server";
import {
  requireAuth,
  requireParticipant,
} from "@/lib/messenger/server-helpers";
import {
  updateConversationSchema,
  uuidSchema,
} from "@/lib/messenger/validation";

interface RouteParams {
  params: Promise<{ conversationId: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { conversationId } = await params;
  if (!uuidSchema.safeParse(conversationId).success) {
    return NextResponse.json(
      { error: "Invalid conversation ID" },
      { status: 400 }
    );
  }

  const { supabase, user } = auth.ctx;
  const isMember = await requireParticipant(supabase, conversationId, user.id);
  if (!isMember) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: conversation, error: convError } = await supabase
    .from("conversations")
    .select("*")
    .eq("id", conversationId)
    .single();

  if (convError || !conversation) {
    return NextResponse.json(
      { error: "Conversation not found" },
      { status: 404 }
    );
  }

  const { data: participants, error: partError } = await supabase
    .from("conversation_participants")
    .select(
      `
      user_id,
      role,
      last_read_at,
      is_muted,
      is_pinned,
      is_archived,
      profiles:user_id (
        username,
        email,
        user_link,
        profile_picture,
        is_online
      )
    `
    )
    .eq("conversation_id", conversationId);

  if (partError) {
    return NextResponse.json(
      { error: "Failed to load participants" },
      { status: 500 }
    );
  }

  const normalizedParticipants = (participants ?? []).map((p) => {
    const prof = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
    return {
      user_id: p.user_id,
      role: p.role,
      last_read_at: p.last_read_at,
      username: prof?.username ?? "Unknown",
      email: prof?.email ?? "",
      user_link: prof?.user_link ?? "",
      profile_picture: prof?.profile_picture ?? null,
      is_online: Boolean(prof?.is_online),
    };
  });

  const me = (participants ?? []).find((p) => p.user_id === user.id);

  return NextResponse.json({
    conversation: {
      id: conversation.id,
      is_group: conversation.is_group,
      name: conversation.name,
      avatar_url: conversation.avatar_url,
      created_at: conversation.created_at,
      updated_at: conversation.updated_at,
      last_message_at: conversation.last_message_at,
      role: me?.role ?? "member",
      last_read_at: me?.last_read_at ?? null,
      is_muted: Boolean(me?.is_muted),
      is_pinned: Boolean(me?.is_pinned),
      is_archived: Boolean(me?.is_archived),
      participants: normalizedParticipants,
      last_message: null,
      unread_count: 0,
    },
  });
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { conversationId } = await params;
  if (!uuidSchema.safeParse(conversationId).success) {
    return NextResponse.json(
      { error: "Invalid conversation ID" },
      { status: 400 }
    );
  }

  const { supabase, user } = auth.ctx;
  const isMember = await requireParticipant(supabase, conversationId, user.id);
  if (!isMember) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = updateConversationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { is_muted, is_pinned, is_archived, name } = parsed.data;

  // Update participant-level preferences
  const prefUpdates: Record<string, boolean> = {};
  if (is_muted !== undefined) prefUpdates.is_muted = is_muted;
  if (is_pinned !== undefined) prefUpdates.is_pinned = is_pinned;
  if (is_archived !== undefined) prefUpdates.is_archived = is_archived;

  if (Object.keys(prefUpdates).length > 0) {
    const { error } = await supabase
      .from("conversation_participants")
      .update(prefUpdates)
      .eq("conversation_id", conversationId)
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json(
        { error: "Failed to update conversation preferences" },
        { status: 500 }
      );
    }
  }

  // Update group name if requested
  if (name !== undefined) {
    const { error } = await supabase
      .from("conversations")
      .update({ name, updated_at: new Date().toISOString() })
      .eq("id", conversationId)
      .eq("is_group", true);

    if (error) {
      return NextResponse.json(
        { error: "Failed to rename group" },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ success: true });
}
