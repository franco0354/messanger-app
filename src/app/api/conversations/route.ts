import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/messenger/server-helpers";
import {
  conversationsQuerySchema,
  createConversationSchema,
} from "@/lib/messenger/validation";
import { checkRateLimit } from "@/lib/messenger/rate-limit";

export async function GET(request: NextRequest) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { supabase } = auth.ctx;
  const parsed = conversationsQuerySchema.safeParse({
    q: request.nextUrl.searchParams.get("q") ?? undefined,
    archived: request.nextUrl.searchParams.get("archived") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { data, error } = await supabase.rpc("get_user_conversations", {
    p_search: parsed.data.q || null,
    p_include_archived: parsed.data.archived,
  });

  if (error) {
    return NextResponse.json(
      { error: "Failed to load conversations" },
      { status: 500 }
    );
  }

  // Defensively strip private participant emails from RPC payload
  const sanitized = (Array.isArray(data) ? data : []).map((conv) => {
    if (!conv || !Array.isArray(conv.participants)) return conv;
    return {
      ...conv,
      participants: conv.participants.map(
        (p: Record<string, unknown>) => {
          const { email: _omitted, ...publicFields } = p;
          void _omitted;
          return publicFields;
        }
      ),
    };
  });

  return NextResponse.json({ conversations: sanitized });
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth.ctx;

  const rate = checkRateLimit(`create-conv:${user.id}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many conversations created. Please wait a moment." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createConversationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (parsed.data.type === "dm") {
    if (parsed.data.targetUserId === user.id) {
      return NextResponse.json(
        { error: "Cannot start a conversation with yourself" },
        { status: 400 }
      );
    }

    const { data: conversationId, error } = await supabase.rpc(
      "find_or_create_dm",
      { p_other_user_id: parsed.data.targetUserId }
    );

    if (error || !conversationId) {
      return NextResponse.json(
        { error: "Failed to start conversation" },
        { status: 400 }
      );
    }

    return NextResponse.json({ id: conversationId }, { status: 201 });
  }

  const uniqueMemberIds = Array.from(
    new Set(parsed.data.memberIds.filter((id) => id !== user.id))
  );

  if (uniqueMemberIds.length === 0) {
    return NextResponse.json(
      { error: "Select at least one other member" },
      { status: 400 }
    );
  }

  const { data: conversationId, error } = await supabase.rpc(
    "create_group_conversation",
    {
      p_name: parsed.data.name,
      p_member_ids: uniqueMemberIds,
    }
  );

  if (error || !conversationId) {
    return NextResponse.json(
      { error: "Failed to create group chat" },
      { status: 400 }
    );
  }

  return NextResponse.json({ id: conversationId }, { status: 201 });
}
