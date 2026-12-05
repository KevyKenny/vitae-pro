"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

/**
 * Handles legacy Supabase redirects that put tokens or errors in the URL hash
 * (server routes cannot read `#...`). Prefer TokenHash email templates so
 * recovery lands on `/auth/callback?token_hash=...` instead.
 */
export function AuthHashHandler() {
  const router = useRouter();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = window.location.hash.replace(/^#/, "");
    if (!raw) return;

    const params = new URLSearchParams(raw);
    const error = params.get("error_description") ?? params.get("error");
    const errorCode = params.get("error_code");
    const accessToken = params.get("access_token");
    const refreshToken = params.get("refresh_token");
    const type = params.get("type");

    // Clear the hash so a refresh does not re-process it.
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}`,
    );

    if (error || errorCode === "otp_expired") {
      const message = (error ?? "Email link is invalid or has expired")
        .replace(/\+/g, " ")
        .slice(0, 180);
      toast.error("Reset link expired", {
        description: `${message}. Request a new link from Forgot password.`,
      });
      router.replace("/auth/forgot-password?error=reset_link_invalid");
      return;
    }

    if (accessToken && refreshToken) {
      void (async () => {
        const supabase = createClient();
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (sessionError) {
          toast.error("Could not open reset link", {
            description: "Request a new password reset email and try again.",
          });
          router.replace("/auth/forgot-password?error=reset_link_invalid");
          return;
        }
        if (type === "recovery") {
          router.replace("/auth/reset-password");
          return;
        }
        router.replace("/auth/transition");
      })();
    }
  }, [router]);

  return null;
}
