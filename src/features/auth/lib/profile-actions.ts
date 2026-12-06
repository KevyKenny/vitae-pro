import type { Profile } from "@/lib/database/types";
import { calculateProfileCompletion } from "@/lib/auth/profile-completion";
import { createClient } from "@/lib/supabase/client";
import type { OnboardingValues } from "@/features/onboarding/schemas/onboarding";

export type ProfileUpdateInput = {
  first_name?: string | null;
  last_name?: string | null;
  professional_title?: string | null;
  email?: string | null;
  phone?: string | null;
  location?: string | null;
  country?: string | null;
  linkedin_url?: string | null;
  portfolio_url?: string | null;
  github_url?: string | null;
  website_url?: string | null;
  career_level?: string | null;
  industry?: string | null;
  years_of_experience?: number | null;
  employment_status?: string | null;
  preferred_language?: string | null;
  onboarding_completed?: boolean;
};

export async function updateCurrentProfile(
  patch: ProfileUpdateInput,
): Promise<Profile> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { data: existing } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const merged = { ...(existing ?? {}), ...patch } as Profile;
  const profile_completion = calculateProfileCompletion(merged);

  const { data, error } = await supabase
    .from("profiles")
    .update({ ...patch, profile_completion })
    .eq("id", user.id)
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

function clean(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * Saves onboarding answers to `profiles` only. Theme, AI flags, and goals are no
 * longer collected here, so `user_preferences` is intentionally left untouched.
 */
export async function persistOnboardingProgress(
  values: Partial<OnboardingValues>,
  options?: { complete?: boolean },
) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { data: existing } = await supabase
    .from("profiles")
    .select("onboarding_completed")
    .eq("id", user.id)
    .maybeSingle();

  const patch: ProfileUpdateInput = {
    first_name: clean(values.firstName),
    last_name: clean(values.lastName),
    professional_title: clean(values.profession),
    phone: clean(values.phone),
    location: clean(values.address),
  };

  if (options?.complete) {
    patch.onboarding_completed = true;
  } else if (!existing?.onboarding_completed) {
    patch.onboarding_completed = false;
  }

  // Drop undefined keys so partial saves never null out existing data.
  const definedPatch = Object.fromEntries(
    Object.entries(patch).filter(([, value]) => value !== undefined),
  ) as ProfileUpdateInput;

  return updateCurrentProfile(definedPatch);
}
