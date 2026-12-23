import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/messenger/server-helpers";

export async function GET(request: NextRequest) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth.ctx;
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);

  let query = supabase
    .from("profiles")
    .select("id, username, email, user_link, profile_picture, is_online")
    .neq("id", user.id)
    .order("username", { ascending: true })
    .limit(20);

  if (q.length > 0) {
    // Escape PostgREST pattern metacharacters safely
    const safe = q.replace(/[%_\\]/g, "\\$&");
    query = query.or(`username.ilike.%${safe}%,email.ilike.%${safe}%`);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json(
      { error: "Failed to search users" },
      { status: 500 }
    );
  }

  return NextResponse.json({ users: data ?? [] });
}
