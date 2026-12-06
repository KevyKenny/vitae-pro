"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BriefcaseBusiness,
  MapPin,
  Pencil,
  Phone,
  Sparkles,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { IllustrationContainer } from "@/features/auth/components";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { persistOnboardingProgress } from "@/features/auth/lib/profile-actions";
import { ProgressStepper } from "@/features/onboarding/components";
import {
  onboardingSchema,
  PHONE_PATTERN,
  type OnboardingValues,
} from "@/features/onboarding/schemas/onboarding";
import { authErrorMessage } from "@/lib/auth/errors";

const STEPS = ["Welcome", "About you", "Review"] as const;
const LAST_STEP = STEPS.length - 1;

type DraftState = Partial<OnboardingValues>;

function IconField({
  id,
  label,
  icon,
  className,
  children,
}: {
  id: string;
  label: string;
  icon: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <Label htmlFor={id} className="mb-2 block">
        {label}
      </Label>
      <div className="relative">
        <span
          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-faint [&_svg]:size-4"
          aria-hidden
        >
          {icon}
        </span>
        {children}
      </div>
    </div>
  );
}

export function OnboardingWizard() {
  const router = useRouter();
  const { user, profile, loading: authLoading, refreshProfile } = useAuth();
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [step, setStep] = useState(0);
  const [data, setData] = useState<DraftState>({});

  useEffect(() => {
    if (authLoading || hydrated) return;
    if (!user) {
      router.replace("/auth/sign-in");
      return;
    }
    if (profile?.onboarding_completed) {
      router.replace("/cvs");
      return;
    }

    const nextDraft: DraftState = {
      firstName: profile?.first_name ?? "",
      lastName: profile?.last_name ?? "",
      profession: profile?.professional_title ?? "",
      phone: profile?.phone ?? "",
      address: profile?.location ?? "",
    };

    // Defer so React Compiler / lint does not treat this as cascading render sync.
    const id = window.setTimeout(() => {
      setData(nextDraft);
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, [authLoading, hydrated, user, profile, router]);

  function update<K extends keyof OnboardingValues>(
    key: K,
    value: OnboardingValues[K],
  ) {
    setData((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSaveForLater() {
    setSaving(true);
    try {
      await persistOnboardingProgress(data, { complete: false });
      await refreshProfile();
      toast.success("Progress saved", {
        description: "You can return to onboarding anytime.",
      });
    } catch (error) {
      toast.error(authErrorMessage(error, "Could not save progress."));
    } finally {
      setSaving(false);
    }
  }

  const phoneValid = PHONE_PATTERN.test((data.phone ?? "").trim());

  function aboutYouComplete(): boolean {
    return onboardingSchema.safeParse(data).success;
  }

  function canContinue(): boolean {
    return step === 1 ? aboutYouComplete() : true;
  }

  function next() {
    if (!canContinue()) {
      const issue = onboardingSchema.safeParse(data);
      toast.error(
        !issue.success
          ? (issue.error.issues[0]?.message ?? "Please complete this step.")
          : "Please complete this step to continue.",
      );
      return;
    }
    setStep((s) => Math.min(s + 1, LAST_STEP));
  }

  function previous() {
    setStep((s) => Math.max(s - 1, 0));
  }

  async function finish() {
    const parsed = onboardingSchema.safeParse(data);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check your details.");
      setStep(1);
      return;
    }

    try {
      setCompleting(true);
      await persistOnboardingProgress(parsed.data, { complete: true });
      await refreshProfile();
      router.push("/create-cv");
      router.refresh();
    } catch (error) {
      toast.error(authErrorMessage(error, "Could not finish onboarding."));
      setCompleting(false);
    }
  }

  if (authLoading || !hydrated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-paper">
        <p className="text-sm text-ink-soft">Loading your profile…</p>
      </div>
    );
  }

  const reviewRows: { label: string; value: string; icon: ReactNode }[] = [
    {
      label: "Name",
      value: `${data.firstName ?? ""} ${data.lastName ?? ""}`.trim() || "—",
      icon: <UserRound />,
    },
    {
      label: "Profession",
      value: data.profession?.trim() || "—",
      icon: <BriefcaseBusiness />,
    },
    {
      label: "Phone",
      value: data.phone?.trim() || "—",
      icon: <Phone />,
    },
    {
      label: "Address",
      value: data.address?.trim() || "—",
      icon: <MapPin />,
    },
  ];

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-5 py-8 sm:px-8">
      <div className="mb-8 flex items-center justify-between gap-4">
        <Logo href="/" />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {step > 0 ? (
            <Button
              type="button"
              variant="ghost"
              onClick={handleSaveForLater}
              disabled={saving || completing}
            >
              {saving ? "Saving…" : "Save & continue later"}
            </Button>
          ) : null}
        </div>
      </div>

      <ProgressStepper
        steps={[...STEPS]}
        currentStep={step}
        className="mb-10"
      />

      <div className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {step === 0 && (
              <div className="flex flex-col items-center text-center">
                <IllustrationContainer tone="emerald" className="mb-8">
                  <Sparkles className="size-14 text-emerald" aria-hidden />
                </IllustrationContainer>
                <h1 className="font-serif text-3xl font-semibold text-ink sm:text-4xl">
                  Welcome to VitatePro
                </h1>
                <p className="mt-4 max-w-lg text-ink-soft">
                  Tell us a little about yourself and we&apos;ll get your
                  first professional CV started in minutes.
                </p>
                <Button
                  type="button"
                  shape="soft"
                  size="lg"
                  className="mt-8 rounded-[8px]"
                  onClick={next}
                >
                  Get started
                </Button>
              </div>
            )}

            {step === 1 && (
              <div>
                <h1 className="font-serif text-3xl font-semibold text-ink">
                  Tell us about yourself
                </h1>
                <p className="mt-2 text-ink-soft">
                  These details appear on your CV, so employers can reach you.
                </p>
                <div className="mt-8 grid gap-4 sm:grid-cols-2">
                  <IconField
                    id="firstName"
                    label="First name"
                    icon={<UserRound />}
                  >
                    <Input
                      id="firstName"
                      className="pl-10"
                      value={data.firstName ?? ""}
                      onChange={(e) => update("firstName", e.target.value)}
                      autoComplete="given-name"
                    />
                  </IconField>
                  <IconField
                    id="lastName"
                    label="Last name"
                    icon={<UserRound />}
                  >
                    <Input
                      id="lastName"
                      className="pl-10"
                      value={data.lastName ?? ""}
                      onChange={(e) => update("lastName", e.target.value)}
                      autoComplete="family-name"
                    />
                  </IconField>
                  <IconField
                    id="profession"
                    label="Profession"
                    icon={<BriefcaseBusiness />}
                    className="sm:col-span-2"
                  >
                    <Input
                      id="profession"
                      className="pl-10"
                      value={data.profession ?? ""}
                      onChange={(e) => update("profession", e.target.value)}
                      placeholder="e.g. Product Designer"
                      autoComplete="organization-title"
                    />
                  </IconField>
                  <IconField id="phone" label="Phone number" icon={<Phone />}>
                    <Input
                      id="phone"
                      type="tel"
                      inputMode="tel"
                      className="pl-10"
                      value={data.phone ?? ""}
                      onChange={(e) => update("phone", e.target.value)}
                      placeholder="+263 77 123 4567"
                      autoComplete="tel"
                      aria-invalid={Boolean(data.phone?.trim()) && !phoneValid}
                    />
                  </IconField>
                  <IconField id="address" label="Address" icon={<MapPin />}>
                    <Input
                      id="address"
                      className="pl-10"
                      value={data.address ?? ""}
                      onChange={(e) => update("address", e.target.value)}
                      placeholder="City, Country"
                      autoComplete="street-address"
                    />
                  </IconField>
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h1 className="font-serif text-3xl font-semibold text-ink">
                  Review your details
                </h1>
                <p className="mt-2 text-ink-soft">
                  Make sure everything looks right. You can change any of this
                  later in Settings.
                </p>
                <dl className="mt-8 divide-y divide-line rounded-[16px] border border-line bg-surface">
                  {reviewRows.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center gap-4 px-5 py-4"
                    >
                      <span
                        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-wash text-emerald [&_svg]:size-4"
                        aria-hidden
                      >
                        {row.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <dt className="text-xs font-medium tracking-wide text-ink-faint uppercase">
                          {row.label}
                        </dt>
                        <dd className="mt-0.5 text-sm font-medium break-words text-ink">
                          {row.value}
                        </dd>
                      </div>
                    </div>
                  ))}
                </dl>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="mt-3"
                  onClick={() => setStep(1)}
                >
                  <Pencil className="size-3.5" aria-hidden />
                  Edit details
                </Button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {step > 0 ? (
        <div className="mt-10 flex items-center justify-between gap-3 border-t border-line pt-6">
          <Button
            type="button"
            variant="outline"
            shape="soft"
            onClick={previous}
            disabled={completing}
          >
            Previous
          </Button>
          {step < LAST_STEP ? (
            <Button
              type="button"
              shape="soft"
              onClick={next}
              disabled={!canContinue()}
            >
              Next
            </Button>
          ) : (
            <Button
              type="button"
              shape="soft"
              onClick={finish}
              disabled={completing}
            >
              {completing ? "Saving…" : "Finish & create my CV"}
            </Button>
          )}
        </div>
      ) : null}
    </div>
  );
}
