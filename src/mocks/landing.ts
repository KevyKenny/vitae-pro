import { COVER_LETTERS_ENABLED } from "@/lib/constants/features";

export const landingStats = [
  { id: "users", label: "Professionals onboarding", value: 48000, suffix: "+" },
  { id: "cvs", label: "CVs created", value: 210000, suffix: "+" },
  { id: "ai", label: "AI improvements", value: 1900000, suffix: "+" },
  { id: "templates", label: "Premium templates", value: 14, suffix: "" },
];

export const landingSteps = [
  {
    id: "1",
    title: "Enter your details",
    description: "Add your experience, education, and skills — free.",
  },
  {
    id: "2",
    title: "Improve with AI",
    description: "Tighten language, add impact, and pick a professional template.",
  },
  {
    id: "3",
    title: "Download when satisfied",
    description:
      "Pay $1.99 to download — it lasts 14 days. Then upgrade to $6/month.",
  },
];

const allLandingAiFeatures = [
  {
    id: "summary",
    title: "AI Professional Summary",
    description: "Open with a sharp, role-aware positioning statement.",
    example: "Product designer with 8 years leading activation systems…",
  },
  {
    id: "experience",
    title: "Experience Improvement",
    description: "Turn vague bullets into measurable achievements.",
    example: "Improved day-7 activation by 18% through onboarding redesign.",
  },
  {
    id: "clarity",
    title: "Clarity Coaching",
    description: "Refine headings, keywords, and structure for a focused story.",
    example: "Turn a dense draft into clear, role-relevant highlights.",
  },
  {
    id: "letter",
    title: "Cover Letter Generation",
    description: "Draft letters matched to a pasted job description.",
    example: "Personalizes greeting, tone, and proof points per company.",
  },
  {
    id: "grammar",
    title: "Grammar Improvement",
    description: "Light edits for tense, clarity, and consistency.",
    example: "Flags filler and rewrites for recruiter-friendly flow.",
  },
  {
    id: "achievements",
    title: "Achievement Suggestions",
    description: "Prompt metrics where your draft undersells impact.",
    example: "Suggests % lifts, users reached, and cost savings cues.",
  },
] as const;

/** Public AI feature cards — cover-letter card gated by feature flag. */
export const landingAiFeatures = allLandingAiFeatures.filter(
  (f) => COVER_LETTERS_ENABLED || f.id !== "letter",
);

export const landingTestimonials = [
  {
    id: "t1",
    name: "Amara Okonkwo",
    role: "Graduate · Product Design",
    quote:
      "I went from a vague campus CV to something that felt senior — VitatePro forced me to show impact.",
    initials: "AO",
  },
  {
    id: "t2",
    name: "Jonas Meyer",
    role: "Software Engineer",
    quote:
      "The feedback caught gaps I never noticed. I started getting callbacks the same week.",
    initials: "JM",
  },
  {
    id: "t3",
    name: "Priya Shah",
    role: "Marketing Lead",
    quote:
      "The AI coach turned my vague job bullets into clear impact statements recruiters actually notice.",
    initials: "PS",
  },
  {
    id: "t4",
    name: "Elena Vos",
    role: "Career switcher · Ops → PM",
    quote:
      "It reframed my operations wins into product language. Recruiters finally understood my story.",
    initials: "EV",
  },
];

const allLandingFaqs = [
  {
    id: "free",
    question: "Is VitatePro free?",
    answer:
      "Yes. Create and edit your CV for free. Pay $1.99 when you download — that access lasts 14 days. After that, upgrade to $6/month.",
  },
  {
    id: "when-pay",
    question: "When do I pay?",
    answer:
      "Pay $1.99 when you download the finished CV. That unlocks downloads for 14 days. After 14 days, upgrade to $6/month to keep downloading.",
  },
  {
    id: "write",
    question: "Can AI write my CV?",
    answer:
      "AI drafts and improves sections from your experience. You stay in control — accept, edit, or reject every suggestion.",
  },
  {
    id: "professional-templates",
    question: "Do the templates look professional?",
    answer:
      "Yes — each layout uses polished typography, balanced spacing, and clear sections to help your experience stand out.",
  },
  {
    id: "customize",
    question: "Can I customize designs?",
    answer:
      "Yes — colors, typography, layout, and section visibility in the Customization Studio before you apply a template to your CV.",
  },
  {
    id: "letters",
    question: "Can I create cover letters?",
    answer:
      "Paste a job description, pick a tone, and generate a personalized letter that mirrors your CV’s strongest achievements.",
  },
] as const;

/** Public FAQs — cover-letter Q&A gated by feature flag. */
export const landingFaqs = allLandingFaqs.filter(
  (faq) => COVER_LETTERS_ENABLED || faq.id !== "letters",
);

export const landingTemplatePreview = [
  { id: "modern", name: "Modern", accent: "#1F4D3D" },
  { id: "executive", name: "Executive", accent: "#1B1D1B" },
  { id: "minimal", name: "Minimal", accent: "#6B7A63" },
  { id: "creative", name: "Creative", accent: "#2F7A5C" },
  { id: "folio", name: "Folio", accent: "#2C3E50" },
];
