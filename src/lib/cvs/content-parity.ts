import type { CvDocument, ExperienceEntry } from "@/features/cv-editor/types";

/** Content fingerprint for Duplicate verification — ignores entity ids / timestamps. */
export function cvContentFingerprint(doc: CvDocument) {
  return {
    titleBase: doc.title.replace(/\s*—\s*(Copy|.+)$/i, "").trim(),
    templateId: doc.templateId,
    rendererKey: doc.rendererKey ?? doc.templateSlug ?? null,
    summary: doc.summary?.trim() ?? "",
    personal: {
      fullName: doc.personal.fullName?.trim() ?? "",
      title: doc.personal.title?.trim() ?? "",
      email: doc.personal.email?.trim() ?? "",
      phone: doc.personal.phone?.trim() ?? "",
      address: doc.personal.address?.trim() ?? "",
      city: doc.personal.city?.trim() ?? "",
      location: doc.personal.location?.trim() ?? "",
      linkedin: doc.personal.linkedin?.trim() ?? "",
      portfolio: doc.personal.portfolio?.trim() ?? "",
      driversLicense: doc.personal.driversLicense?.trim() ?? "",
      socialLinks: [...(doc.personal.socialLinks ?? [])].map((s) => s.trim()).filter(Boolean).sort(),
      customFields: (doc.personal.customFields ?? [])
        .map((f) => `${f.label}:${f.value}`)
        .sort(),
    },
    experience: doc.experience.map(fingerprintExperience),
    education: doc.education.map((entry) => {
      if ("subjects" in entry) {
        return {
          kind: "exam" as const,
          qualificationType: entry.qualificationType,
          schoolName: entry.schoolName,
          yearCompleted: entry.yearCompleted,
          examinationBoard: entry.examinationBoard,
          subjects: entry.subjects.map((s) => `${s.name}:${s.grade}`),
        };
      }
      if ("institution" in entry && "qualification" in entry) {
        return {
          kind: "tertiary" as const,
          qualificationType: entry.qualificationType,
          institution: "institution" in entry ? entry.institution : "",
          qualification: "qualification" in entry ? entry.qualification : "",
          field: "field" in entry ? entry.field : "",
          grade: "grade" in entry ? entry.grade : "",
          startDate: normalizeDateToken(
            "startDate" in entry ? String(entry.startDate ?? "") : "",
          ),
          endDate: normalizeDateToken(
            "endDate" in entry ? String(entry.endDate ?? "") : "",
          ),
        };
      }
      return {
        kind: "other" as const,
        qualificationType: entry.qualificationType,
        entry,
      };
    }),
    skills: doc.skills.map((s) => `${s.category}:${s.name}:${s.level ?? ""}`),
    projects: doc.projects.map(
      (p) => `${p.name}|${p.description}|${p.technologies.join(",")}|${p.link}`,
    ),
    certifications: doc.certifications.map(
      (c) =>
        `${c.name}|${c.provider}|${normalizeDateToken(c.date)}|${c.credentialUrl}`,
    ),
    languages: doc.languages.map((l) => `${l.name}|${l.proficiency}`),
    achievements: doc.achievements.map((a) => `${a.title}|${a.description}`),
    references: doc.references.map(
      (r) => `${r.name}|${r.relationship}|${r.contact}`,
    ),
    sections: doc.sections.map((s) => {
      const content = s.type === "custom" && "content" in s ? String(s.content ?? "") : "";
      return `${s.type}|${s.label}|${s.visible}|${content}`;
    }),
  };
}

function fingerprintExperience(entry: ExperienceEntry) {
  const base = {
    experienceType: entry.experienceType,
    location: "location" in entry ? entry.location : "",
    startMonth: "startMonth" in entry ? entry.startMonth : "",
    startYear: "startYear" in entry ? entry.startYear : "",
    endMonth: "endMonth" in entry ? entry.endMonth : "",
    endYear: "endYear" in entry ? entry.endYear : "",
    current: "current" in entry ? entry.current : false,
    responsibilities:
      "responsibilities" in entry ? [...entry.responsibilities] : [],
    skillsGained: "skillsGained" in entry ? [...entry.skillsGained] : [],
    achievements: "achievements" in entry ? [...entry.achievements] : [],
  };

  if (entry.experienceType === "internship" || entry.experienceType === "industrial-attachment") {
    return {
      ...base,
      company: entry.company,
      role: entry.role,
      department: entry.department,
    };
  }
  if (entry.experienceType === "volunteer") {
    return {
      ...base,
      organization: entry.organization,
      role: entry.role,
    };
  }
  if (entry.experienceType === "freelance") {
    return {
      ...base,
      clientName: entry.clientName,
      projectName: entry.projectName,
    };
  }
  if (entry.experienceType === "graduate-trainee") {
    return {
      ...base,
      programmeName: entry.programmeName,
      company: entry.company,
    };
  }
  return {
    ...base,
    company: "company" in entry ? entry.company : "",
    position: "position" in entry ? entry.position : "",
  };
}

/** Normalize YYYY-MM / YYYY-MM-DD so persist round-trips compare equal. */
function normalizeDateToken(value: string): string {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed.slice(0, 7);
  if (/^\d{4}-\d{2}$/.test(trimmed)) return trimmed;
  return trimmed;
}

export function assertCvContentParity(
  source: CvDocument,
  clone: CvDocument,
): { ok: true } | { ok: false; missing: string[] } {
  const a = cvContentFingerprint(source);
  const b = cvContentFingerprint(clone);
  const missing: string[] = [];

  const check = (label: string, left: unknown, right: unknown) => {
    if (JSON.stringify(left) !== JSON.stringify(right)) {
      missing.push(label);
    }
  };

  check("summary", a.summary, b.summary);
  check("personal", a.personal, b.personal);
  check("experience", a.experience, b.experience);
  check("education", a.education, b.education);
  check("skills", a.skills, b.skills);
  check("projects", a.projects, b.projects);
  check("certifications", a.certifications, b.certifications);
  check("languages", a.languages, b.languages);
  check("achievements", a.achievements, b.achievements);
  check("references", a.references, b.references);
  check("sections", a.sections, b.sections);

  if (
    a.experience.length !== b.experience.length ||
    a.education.length !== b.education.length ||
    a.skills.length !== b.skills.length
  ) {
    missing.push("counts");
  }

  return missing.length === 0 ? { ok: true } : { ok: false, missing };
}
