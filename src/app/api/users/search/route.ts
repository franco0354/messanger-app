import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/messenger/server-helpers";
import { checkRateLimit } from "@/lib/messenger/rate-limit";

/**
 * Strips PostgREST filter syntax characters (commas, parens, quotes, dots, backslashes)
 * and escapes SQL LIKE wildcards so user input cannot inject extra `.or()` clauses.
 */
function sanitizeSearchTerm(raw: string): string {
  return raw
    .trim()
    .slice(0, 64)
    .replace(/[,()"'\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[%_]/g, "\\$&");
}

export async function GET(request: NextRequest) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth.ctx;

  // Rate limit user directory searches to prevent scraping
  const rate = checkRateLimit(`user-search:${user.id}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many search requests. Please wait a moment." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  const rawQuery = request.nextUrl.searchParams.get("q") ?? "";
  const safe = sanitizeSearchTerm(rawQuery);

  let query = supabase
    .from("profiles")
    .select("id, username, user_link, profile_picture, is_online")
    .neq("id", user.id)
    .order("username", { ascending: true })
    .limit(20);

  if (safe.length > 0) {
    query = query.or(`username.ilike.%${safe}%,user_link.ilike.%${safe}%`);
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
