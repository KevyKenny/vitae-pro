"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/features/auth/components";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { SecurityCard } from "@/features/settings/components/security-card";
import { SettingsPageHeader } from "@/features/settings/components/settings-page-header";
import {
  passwordSchema,
  type PasswordFormValues,
} from "@/features/settings/schemas";
import { authErrorMessage } from "@/lib/auth/errors";
import { createClient } from "@/lib/supabase/client";
import { formatRelativeTime } from "@/lib/utils";

function describeDevice(userAgent: string): string {
  const ua = userAgent.toLowerCase();
  let browser = "Browser";
  if (ua.includes("edg/")) browser = "Edge";
  else if (ua.includes("chrome")) browser = "Chrome";
  else if (ua.includes("safari") && !ua.includes("chrome")) browser = "Safari";
  else if (ua.includes("firefox")) browser = "Firefox";

  let os = "Unknown OS";
  if (ua.includes("windows")) os = "Windows";
  else if (ua.includes("mac os") || ua.includes("macintosh")) os = "macOS";
  else if (ua.includes("android")) os = "Android";
  else if (ua.includes("iphone") || ua.includes("ipad")) os = "iOS";
  else if (ua.includes("linux")) os = "Linux";

  return `${browser} · ${os}`;
}

export function SecuritySettingsView() {
  const router = useRouter();
  const { user } = useAuth();
  const [deviceLabel, setDeviceLabel] = useState("This browser");
  const [lastActiveAt, setLastActiveAt] = useState<string | null>(null);
  const [revokingOthers, setRevokingOthers] = useState(false);
  const [signingOutLocal, setSigningOutLocal] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    mode: "onBlur",
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    setDeviceLabel(describeDevice(navigator.userAgent));

    void (async () => {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      setLastActiveAt(
        session?.user.last_sign_in_at ?? session?.user.updated_at ?? null,
      );
    })();
  }, []);

  async function onChangePassword(values: PasswordFormValues) {
    if (!user?.email) {
      toast.error("You need to be signed in to change your password.");
      return;
    }

    try {
      const supabase = createClient();

      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: values.currentPassword,
      });
      if (verifyError) {
        toast.error(
          authErrorMessage(
            verifyError,
            "Current password is incorrect. Try again or reset it.",
          ),
        );
        return;
      }

      const { error } = await supabase.auth.updateUser({
        password: values.newPassword,
      });
      if (error) throw error;

      reset();
      toast.success("Password updated", {
        description: "Use your new password the next time you sign in.",
      });
    } catch (error) {
      toast.error(
        authErrorMessage(
          error,
          "Could not update your password. Please try again.",
        ),
      );
    }
  }

  async function revokeOtherSessions() {
    setRevokingOthers(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut({ scope: "others" });
      if (error) throw error;
      toast.success("Other devices signed out", {
        description: "Only this browser remains signed in.",
      });
    } catch (error) {
      toast.error(
        authErrorMessage(
          error,
          "Could not sign out other devices. Please try again.",
        ),
      );
    } finally {
      setRevokingOthers(false);
    }
  }

  async function signOutThisDevice() {
    setSigningOutLocal(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) throw error;
      router.push("/auth/sign-in");
      router.refresh();
    } catch (error) {
      toast.error(
        authErrorMessage(error, "Could not sign out. Please try again."),
      );
      setSigningOutLocal(false);
    }
  }

  return (
    <div className="space-y-6">
      <SettingsPageHeader
        title="Security"
        description="Update your password and manage where you’re signed in."
      />

      <SecurityCard
        title="Password"
        description="Use a unique password you don’t reuse elsewhere."
      >
        <form
          className="grid max-w-md gap-3"
          onSubmit={handleSubmit(onChangePassword)}
          noValidate
        >
          <div>
            <Label htmlFor="currentPassword">Current password</Label>
            <PasswordInput
              id="currentPassword"
              className="mt-1.5"
              autoComplete="current-password"
              {...register("currentPassword")}
            />
            {errors.currentPassword ? (
              <p className="mt-1 text-xs text-destructive" role="alert">
                {errors.currentPassword.message}
              </p>
            ) : null}
            <p className="mt-1.5 text-[0.78rem] text-ink-faint">
              Forgot it?{" "}
              <Link
                href="/auth/forgot-password"
                className="font-medium text-ink underline-offset-2 hover:underline"
              >
                Reset password
              </Link>
            </p>
          </div>
          <div>
            <Label htmlFor="newPassword">New password</Label>
            <PasswordInput
              id="newPassword"
              className="mt-1.5"
              autoComplete="new-password"
              {...register("newPassword")}
            />
            {errors.newPassword ? (
              <p className="mt-1 text-xs text-destructive" role="alert">
                {errors.newPassword.message}
              </p>
            ) : null}
          </div>
          <div>
            <Label htmlFor="confirmPassword">Confirm password</Label>
            <PasswordInput
              id="confirmPassword"
              className="mt-1.5"
              autoComplete="new-password"
              {...register("confirmPassword")}
            />
            {errors.confirmPassword ? (
              <p className="mt-1 text-xs text-destructive" role="alert">
                {errors.confirmPassword.message}
              </p>
            ) : null}
          </div>
          <Button
            type="submit"
            shape="soft"
            className="w-fit rounded-[8px]"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Updating…
              </>
            ) : (
              "Change password"
            )}
          </Button>
        </form>
      </SecurityCard>

      <SecurityCard
        title="Signed-in devices"
        description="End sessions on other devices, or sign out of this browser."
        action={
          <Button
            type="button"
            variant="outline"
            shape="soft"
            className="rounded-[8px]"
            disabled={revokingOthers}
            onClick={() => void revokeOtherSessions()}
          >
            {revokingOthers ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Signing out…
              </>
            ) : (
              "Sign out other devices"
            )}
          </Button>
        }
      >
        <div className="flex flex-col gap-2 border-b border-line py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-ink">{deviceLabel}</p>
              <Badge variant="default">This device</Badge>
            </div>
            <p className="text-[0.78rem] text-ink-faint">
              {lastActiveAt
                ? `Signed in ${formatRelativeTime(lastActiveAt)}`
                : "Active session"}
              {user?.email ? ` · ${user.email}` : null}
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            shape="soft"
            className="rounded-[8px]"
            disabled={signingOutLocal}
            onClick={() => void signOutThisDevice()}
          >
            {signingOutLocal ? "Signing out…" : "Sign out"}
          </Button>
        </div>
      </SecurityCard>
    </div>
  );
}
