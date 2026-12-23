import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import type { MessageAttachment } from "./types";

export interface AuthContext {
  supabase: SupabaseClient;
  user: User;
}

export async function requireAuth(): Promise<
  { ok: true; ctx: AuthContext } | { ok: false; response: NextResponse }
> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  return { ok: true, ctx: { supabase, user } };
}

/**
 * Verifies the authenticated user is a participant of the target conversation.
 * Prevents IDOR in addition to Postgres RLS.
 */
export async function requireParticipant(
  supabase: SupabaseClient,
  conversationId: string,
  userId: string
): Promise<boolean> {
  const { data, error } = await supabase
    .from("conversation_participants")
    .select("conversation_id")
    .eq("conversation_id", conversationId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) return false;
  return true;
}

/**
 * Signs private chat-attachments paths in batch (1 hour TTL).
 */
export async function signAttachments(
  supabase: SupabaseClient,
  attachments: MessageAttachment[]
): Promise<MessageAttachment[]> {
  if (attachments.length === 0) return attachments;

  const paths = attachments
    .map((a) => a.storage_path)
    .filter((p) => Boolean(p));

  if (paths.length === 0) return attachments;

  const { data, error } = await supabase.storage
    .from("chat-attachments")
    .createSignedUrls(paths, 3600);

  if (error || !data) return attachments;

  const signedByPath = new Map<string, string>();
  for (const item of data) {
    if (item.path && item.signedUrl) {
      signedByPath.set(item.path, item.signedUrl);
    }
  }

  return attachments.map((att) => ({
    ...att,
    url: signedByPath.get(att.storage_path) ?? att.url,
  }));
}
