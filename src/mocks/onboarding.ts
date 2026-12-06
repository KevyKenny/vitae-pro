export type CountryOption = {
  code: string;
  name: string;
};

export const mockCountries: CountryOption[] = [
  { code: "NG", name: "Nigeria" },
  { code: "GB", name: "United Kingdom" },
  { code: "US", name: "United States" },
  { code: "DE", name: "Germany" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "IE", name: "Ireland" },
  { code: "NL", name: "Netherlands" },
  { code: "ZA", name: "South Africa" },
  { code: "KE", name: "Kenya" },
  { code: "IN", name: "India" },
  { code: "SG", name: "Singapore" },
  { code: "FR", name: "France" },
  { code: "ES", name: "Spain" },
  { code: "AE", name: "United Arab Emirates" },
];

export const mockLanguages = [
  { code: "en", name: "English" },
  { code: "fr", name: "French" },
  { code: "de", name: "German" },
  { code: "es", name: "Spanish" },
  { code: "pt", name: "Portuguese" },
  { code: "ar", name: "Arabic" },
];

export const mockCareerLevels = [
  { value: "student", label: "Student" },
  { value: "graduate", label: "Graduate" },
  { value: "junior", label: "Junior (0–2 years)" },
  { value: "mid", label: "Mid-level (3–5 years)" },
  { value: "senior", label: "Senior (6–10 years)" },
  { value: "executive", label: "Executive / Leadership" },
];

export const mockEmploymentStatuses = [
  { value: "employed", label: "Currently employed" },
  { value: "seeking", label: "Actively seeking" },
  { value: "student", label: "Student" },
  { value: "freelance", label: "Freelancing" },
  { value: "career-break", label: "Career break" },
];
