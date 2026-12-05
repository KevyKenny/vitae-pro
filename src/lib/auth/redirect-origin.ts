/**
 * Origin used for Supabase email redirectTo / emailRedirectTo.
 * Prefer NEXT_PUBLIC_SITE_URL so localhost vs 127.0.0.1 stays consistent
 * with Supabase Site URL configuration.
 */
export function getAuthRedirectOrigin(fallbackOrigin?: string): string {
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (configured) return configured;
  if (fallbackOrigin) return fallbackOrigin.replace(/\/$/, "");
  if (typeof window !== "undefined") return window.location.origin;
  return "http://localhost:3000";
}
