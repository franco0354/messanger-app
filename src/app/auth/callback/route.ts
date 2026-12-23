import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Validates relative redirect path to prevent open redirects (including
 * protocol-relative `//evil.com` and backslash `/\evil.com` bypasses).
 */
function getSafeNextPath(rawNext: string | null, origin: string): string {
  if (!rawNext) return "/messages";
  if (
    !rawNext.startsWith("/") ||
    rawNext.startsWith("//") ||
    rawNext.includes("\\") ||
    /[\r\n\t]/.test(rawNext)
  ) {
    return "/messages";
  }

  try {
    const resolved = new URL(rawNext, origin);
    if (resolved.origin !== origin) return "/messages";
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return "/messages";
  }
}

/**
 * Allowlists trusted hosts before honoring `x-forwarded-host` so attackers
 * cannot poison the redirect target via spoofed headers.
 */
function resolveSafeRedirectBase(request: Request, origin: string): string {
  if (process.env.NODE_ENV === "development") {
    return origin;
  }

  const allowedHosts = new Set<string>([new URL(origin).host]);

  if (process.env.NEXT_PUBLIC_SITE_URL) {
    try {
      allowedHosts.add(new URL(process.env.NEXT_PUBLIC_SITE_URL).host);
    } catch {
      // Ignore malformed env value
    }
  }
  if (process.env.VERCEL_URL) {
    allowedHosts.add(process.env.VERCEL_URL.replace(/^https?:\/\//, ""));
  }

  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();

  if (forwardedHost && allowedHosts.has(forwardedHost)) {
    return `https://${forwardedHost}`;
  }

  return origin;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = getSafeNextPath(searchParams.get("next"), origin);
  const baseUrl = resolveSafeRedirectBase(request, origin);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${baseUrl}${next}`);
    }
  }

  return NextResponse.redirect(`${baseUrl}/?auth_error=oauth_callback_failed`);
}
