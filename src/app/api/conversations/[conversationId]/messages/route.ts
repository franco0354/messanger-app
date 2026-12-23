import { NextRequest, NextResponse } from "next/server";
import {
  requireAuth,
  requireParticipant,
  signAttachments,
} from "@/lib/messenger/server-helpers";
import {
  messagesQuerySchema,
  sendMessageSchema,
  uuidSchema,
} from "@/lib/messenger/validation";
import { checkRateLimit } from "@/lib/messenger/rate-limit";
import type {
  MessageAttachment,
  MessageItem,
  MessageReaction,
  ReplyPreview,
} from "@/lib/messenger/types";

interface RouteParams {
  params: Promise<{ conversationId: string }>;
}

interface RawMessageRow {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string | null;
  reply_to_id: string | null;
  edited_at: string | null;
  deleted_at: string | null;
  created_at: string;
  sender:
    | { username: string; profile_picture: string | null }
    | { username: string; profile_picture: string | null }[]
    | null;
  message_attachments: MessageAttachment[];
  message_reactions: MessageReaction[];
}

export async function GET(request: NextRequest, { params }: RouteParams) {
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

  const parsedQuery = messagesQuerySchema.safeParse({
    cursor: request.nextUrl.searchParams.get("cursor") ?? undefined,
    limit: request.nextUrl.searchParams.get("limit") ?? undefined,
  });

  if (!parsedQuery.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsedQuery.error.flatten() },
      { status: 400 }
    );
  }

  const { cursor, limit } = parsedQuery.data;

  let query = supabase
    .from("messages")
    .select(
      `
      id,
      conversation_id,
      sender_id,
      content,
      reply_to_id,
      edited_at,
      deleted_at,
      created_at,
      sender:sender_id (
        username,
        profile_picture
      ),
      message_attachments (
        id,
        message_id,
        storage_path,
        url,
        type,
        mime_type,
        file_name,
        file_size,
        created_at
      ),
      message_reactions (
        id,
        message_id,
        user_id,
        emoji,
        created_at
      )
    `
    )
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit + 1);

  if (cursor) {
    query = query.lt("created_at", cursor);
  }

  const { data: rows, error } = await query;

  if (error) {
    return NextResponse.json(
      { error: "Failed to load messages" },
      { status: 500 }
    );
  }

  const typedRows = (rows ?? []) as unknown as RawMessageRow[];
  const hasMore = typedRows.length > limit;
  const pageRows = hasMore ? typedRows.slice(0, limit) : typedRows;

  // Batch fetch reply previews to avoid N+1 queries
  const replyIds = Array.from(
    new Set(
      pageRows
        .map((r) => r.reply_to_id)
        .filter((id): id is string => Boolean(id))
    )
  );

  const replyMap = new Map<string, ReplyPreview>();
  if (replyIds.length > 0) {
    const { data: replyRows } = await supabase
      .from("messages")
      .select(
        `
        id,
        sender_id,
        content,
        deleted_at,
        sender:sender_id ( username )
      `
      )
      .in("id", replyIds)
      .eq("conversation_id", conversationId);

    for (const r of replyRows ?? []) {
      const s = Array.isArray(r.sender) ? r.sender[0] : r.sender;
      replyMap.set(r.id, {
        id: r.id,
        sender_id: r.sender_id,
        sender_name: s?.username ?? "Unknown",
        content: r.deleted_at ? null : r.content,
        deleted_at: r.deleted_at,
      });
    }
  }

  // Batch sign all private attachment URLs in one Storage API call
  const allAttachments = pageRows.flatMap((r) => r.message_attachments ?? []);
  const signedAll = await signAttachments(supabase, allAttachments);
  const signedById = new Map(signedAll.map((a) => [a.id, a]));

  // Return chronologically (oldest -> newest) for thread rendering
  const messages: MessageItem[] = pageRows
    .slice()
    .reverse()
    .map((row) => {
      const senderObj = Array.isArray(row.sender) ? row.sender[0] : row.sender;
      const attachments = (row.message_attachments ?? []).map(
        (a) => signedById.get(a.id) ?? a
      );

      return {
        id: row.id,
        conversation_id: row.conversation_id,
        sender_id: row.sender_id,
        sender_name: senderObj?.username ?? "Unknown",
        sender_avatar: senderObj?.profile_picture ?? null,
        content: row.deleted_at ? null : row.content,
        reply_to_id: row.reply_to_id,
        reply_to: row.reply_to_id ? replyMap.get(row.reply_to_id) ?? null : null,
        edited_at: row.edited_at,
        deleted_at: row.deleted_at,
        created_at: row.created_at,
        attachments: row.deleted_at ? [] : attachments,
        reactions: row.message_reactions ?? [],
        status: "sent",
      };
    });

  const nextCursor =
    hasMore && pageRows.length > 0
      ? pageRows[pageRows.length - 1].created_at
      : null;

  return NextResponse.json({
    messages,
    nextCursor,
    hasMore,
  });
}

export async function POST(request: NextRequest, { params }: RouteParams) {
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

  // Rate limit: max 30 messages per 10 seconds per user
  const rate = checkRateLimit(`send-msg:${user.id}`, 30, 10_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "You are sending messages too fast. Please slow down." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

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

  const parsed = sendMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { content, reply_to_id, attachments } = parsed.data;

  // Validate reply_to_id belongs to the same conversation (prevents cross-conversation leak)
  let replyPreview: ReplyPreview | null = null;
  if (reply_to_id) {
    const { data: replyRow } = await supabase
      .from("messages")
      .select(
        `
        id,
        sender_id,
        content,
        deleted_at,
        sender:sender_id ( username )
      `
      )
      .eq("id", reply_to_id)
      .eq("conversation_id", conversationId)
      .maybeSingle();

    if (!replyRow) {
      return NextResponse.json(
        { error: "Replied message not found in this conversation" },
        { status: 400 }
      );
    }

    const s = Array.isArray(replyRow.sender)
      ? replyRow.sender[0]
      : replyRow.sender;
    replyPreview = {
      id: replyRow.id,
      sender_id: replyRow.sender_id,
      sender_name: s?.username ?? "Unknown",
      content: replyRow.deleted_at ? null : replyRow.content,
      deleted_at: replyRow.deleted_at,
    };
  }

  // Validate attachment storage_paths belong to this conversation & user and block traversal
  const expectedPrefix = `${conversationId}/${user.id}/`;
  for (const att of attachments) {
    if (
      !att.storage_path.startsWith(expectedPrefix) ||
      att.storage_path.includes("..") ||
      att.storage_path.includes("\\") ||
      att.storage_path.includes("\0") ||
      att.storage_path.includes("//")
    ) {
      return NextResponse.json(
        { error: "Invalid attachment path for this conversation" },
        { status: 403 }
      );
    }
  }

  const { data: inserted, error: insertError } = await supabase
    .from("messages")
    .insert({
      conversation_id: conversationId,
      sender_id: user.id,
      content,
      reply_to_id: reply_to_id ?? null,
    })
    .select(
      `
      id,
      conversation_id,
      sender_id,
      content,
      reply_to_id,
      edited_at,
      deleted_at,
      created_at,
      sender:sender_id (
        username,
        profile_picture
      )
    `
    )
    .single();

  if (insertError || !inserted) {
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    );
  }

  let savedAttachments: MessageAttachment[] = [];
  if (attachments.length > 0) {
    const { data: attRows, error: attError } = await supabase
      .from("message_attachments")
      .insert(
        attachments.map((att) => ({
          message_id: inserted.id,
          storage_path: att.storage_path,
          url: att.url,
          type: att.type,
          mime_type: att.mime_type,
          file_name: att.file_name,
          file_size: att.file_size,
        }))
      )
      .select("*");

    if (!attError && attRows) {
      savedAttachments = await signAttachments(
        supabase,
        attRows as MessageAttachment[]
      );
    }
  }

  // Mark sender's own last_read_at so sender never gets unread count for own messages
  await supabase
    .from("conversation_participants")
    .update({ last_read_at: inserted.created_at })
    .eq("conversation_id", conversationId)
    .eq("user_id", user.id);

  const senderObj = Array.isArray(inserted.sender)
    ? inserted.sender[0]
    : inserted.sender;

  const messageItem: MessageItem = {
    id: inserted.id,
    conversation_id: inserted.conversation_id,
    sender_id: inserted.sender_id,
    sender_name: senderObj?.username ?? "You",
    sender_avatar: senderObj?.profile_picture ?? null,
    content: inserted.content,
    reply_to_id: inserted.reply_to_id,
    reply_to: replyPreview,
    edited_at: inserted.edited_at,
    deleted_at: inserted.deleted_at,
    created_at: inserted.created_at,
    attachments: savedAttachments,
    reactions: [],
    status: "sent",
  };

  return NextResponse.json({ message: messageItem }, { status: 201 });
}
