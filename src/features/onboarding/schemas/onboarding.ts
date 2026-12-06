import { z } from "zod";

/** Digits, spaces and + ( ) - . with at least 7 digits. */
export const PHONE_PATTERN = /^\+?[\d\s().-]{7,24}$/;

export const profileStepSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  profession: z.string().trim().min(2, "Enter your profession"),
  phone: z
    .string()
    .trim()
    .regex(PHONE_PATTERN, "Enter a valid phone number")
    .refine((v) => v.replace(/\D/g, "").length >= 7, "Enter a valid phone number"),
  address: z.string().trim().min(3, "Enter your address").max(200),
});

/** Onboarding collects only the About-you profile fields. */
export const onboardingSchema = profileStepSchema;

export type OnboardingValues = z.infer<typeof onboardingSchema>;
export type ProfileStepValues = z.infer<typeof profileStepSchema>;
