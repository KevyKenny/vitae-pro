"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AuthCard,
  IllustrationContainer,
  SuccessAnimation,
} from "@/features/auth/components";
import {
  forgotPasswordSchema,
  type ForgotPasswordValues,
} from "@/features/auth/schemas/auth";
import { authErrorMessage } from "@/lib/auth/errors";
import { getAuthRedirectOrigin } from "@/lib/auth/redirect-origin";
import { createClient } from "@/lib/supabase/client";

function ForgotPasswordForm() {
  const searchParams = useSearchParams();
  const [sentTo, setSentTo] = useState<string | null>(null);

  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
    mode: "onBlur",
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  useEffect(() => {
    if (searchParams.get("error") !== "reset_link_invalid") return;
    const message =
      searchParams.get("message")?.replace(/\+/g, " ") ||
      "That reset link is invalid or has expired. Request a new one below.";
    toast.error("Reset link expired", { description: message });
  }, [searchParams]);

  async function onSubmit(values: ForgotPasswordValues) {
    try {
      const supabase = createClient();
      const origin = getAuthRedirectOrigin(window.location.origin);
      const { error } = await supabase.auth.resetPasswordForEmail(
        values.email.trim(),
        {
          redirectTo: `${origin}/auth/callback?type=recovery&next=/auth/reset-password`,
        },
      );
      if (error) throw error;
      setSentTo(values.email.trim());
    } catch (error) {
      toast.error(authErrorMessage(error, "Could not send reset link."));
    }
  }

  if (sentTo) {
    return (
      <AuthCard
        title="Check your inbox"
        subtitle={`We sent a reset link to ${sentTo}. It expires in about an hour.`}
        footer={
          <Button
            asChild
            variant="outline"
            shape="soft"
            className="w-full rounded-[8px]"
          >
            <Link href="/auth/sign-in">
              <ArrowLeft className="size-4" />
              Back to sign in
            </Link>
          </Button>
        }
      >
        <div className="mb-2 flex justify-center">
          <IllustrationContainer tone="emerald" className="max-h-48 max-w-48">
            <SuccessAnimation size="md" />
          </IllustrationContainer>
        </div>
        <p className="text-center text-sm text-ink-soft">
          Didn&apos;t get it? Check spam, or{" "}
          <button
            type="button"
            className="font-semibold text-emerald hover:underline"
            onClick={() => setSentTo(null)}
          >
            try another email
          </button>
          .
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Reset your password"
      subtitle="Enter your email and we'll send a secure link to choose a new password."
      footer={
        <Button asChild variant="ghost" className="w-full">
          <Link href="/auth/sign-in">
            <ArrowLeft className="size-4" />
            Back to sign in
          </Link>
        </Button>
      }
    >
      <div className="mb-6 flex justify-center">
        <IllustrationContainer tone="emerald" className="max-h-40 max-w-40">
          <Mail className="size-14 text-emerald" aria-hidden />
        </IllustrationContainer>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            disabled={isSubmitting}
            {...register("email")}
          />
          {errors.email ? (
            <p className="text-xs font-medium text-destructive">
              {errors.email.message}
            </p>
          ) : null}
        </div>
        <Button
          type="submit"
          shape="soft"
          disabled={isSubmitting}
          className="h-11 w-full rounded-[8px]"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Sending…
            </>
          ) : (
            "Send reset link"
          )}
        </Button>
      </form>
    </AuthCard>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense
      fallback={
        <AuthCard title="Reset your password" subtitle="Loading…">
          <div className="flex justify-center py-10">
            <Loader2 className="size-6 animate-spin text-emerald" />
          </div>
        </AuthCard>
      }
    >
      <ForgotPasswordForm />
    </Suspense>
  );
}
