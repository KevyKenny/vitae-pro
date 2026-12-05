import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

/**
 * Handles email confirmation and password-recovery redirects from Supabase.
 *
 * Supports:
 * - PKCE `?code=` exchange (legacy ConfirmationURL redirects)
 * - `?token_hash=&type=` verifyOtp (recommended TokenHash email templates)
 *
 * Configure in Supabase: Authentication → URL Configuration
 * - Site URL: same origin users open (e.g. http://localhost:3000)
 * - Redirect URLs: {SITE_URL}/auth/callback
 *
 * Hosted email templates: paste `supabase/templates/*.html` into
 * Authentication → Email Templates (use TokenHash links, not ConfirmationURL).
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const typeParam = searchParams.get("type");
  const next = searchParams.get("next") ?? "/auth/transition";
  const errorDescription =
    searchParams.get("error_description") ?? searchParams.get("error");

  const failRedirect = (reason?: string | null) => {
    const url = new URL(`${origin}/auth/forgot-password`);
    url.searchParams.set("error", "reset_link_invalid");
    if (reason) {
      url.searchParams.set(
        "message",
        reason.replace(/\+/g, " ").slice(0, 180),
      );
    }
    return NextResponse.redirect(url);
  };

  if (errorDescription) {
    return failRedirect(errorDescription);
  }

  const supabase = await createClient();

  if (tokenHash && typeParam) {
    const type = typeParam as EmailOtpType;
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });

    if (!error) {
      if (type === "recovery") {
        return NextResponse.redirect(`${origin}/auth/reset-password`);
      }
      const safeNext = safeInternalPath(next);
      return NextResponse.redirect(`${origin}${safeNext}`);
    }

    if (type === "recovery") {
      return failRedirect(error.message);
    }

    return NextResponse.redirect(
      `${origin}/auth/sign-in?error=auth_callback_failed`,
    );
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      if (typeParam === "recovery" || next.includes("reset-password")) {
        return NextResponse.redirect(`${origin}/auth/reset-password`);
      }
      const safeNext = safeInternalPath(next);
      return NextResponse.redirect(`${origin}${safeNext}`);
    }

    if (typeParam === "recovery" || next.includes("reset-password")) {
      return failRedirect(error.message);
    }

    return NextResponse.redirect(
      `${origin}/auth/sign-in?error=auth_callback_failed`,
    );
  }

  if (typeParam === "recovery" || next.includes("reset-password")) {
    return failRedirect("Email link is invalid or has expired");
  }

  return NextResponse.redirect(
    `${origin}/auth/sign-in?error=auth_callback_failed`,
  );
}

function safeInternalPath(next: string): string {
  if (!next) return "/auth/transition";
  try {
    if (next.startsWith("http://") || next.startsWith("https://")) {
      const url = new URL(next);
      return url.pathname.startsWith("/") ? url.pathname : "/auth/transition";
    }
  } catch {
    return "/auth/transition";
  }
  return next.startsWith("/") ? next.split("?")[0] || "/auth/transition" : "/auth/transition";
}
