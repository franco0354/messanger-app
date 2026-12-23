import { NextRequest, NextResponse } from "next/server";
import {
  requireAuth,
  requireParticipant,
} from "@/lib/messenger/server-helpers";
import { uuidSchema } from "@/lib/messenger/validation";

interface RouteParams {
  params: Promise<{ conversationId: string }>;
}

export async function POST(_request: NextRequest, { params }: RouteParams) {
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

  const now = new Date().toISOString();
  const { error } = await supabase
    .from("conversation_participants")
    .update({ last_read_at: now })
    .eq("conversation_id", conversationId)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to update read receipt" },
      { status: 500 }
    );
  }

  return NextResponse.json({ last_read_at: now });
}
