import { describe, expect, it } from "vitest";
import { assertCvContentParity } from "@/lib/cvs/content-parity";
import { ensureDocumentSections } from "@/lib/cvs/defaults";
import { cloneDocumentWithNewIds, isUuid } from "@/lib/cvs/ids";
import {
  assembleCvDocument,
  documentToPersistPayload,
  type CvDocumentParts,
} from "@/lib/cvs/mappers";
import { kennedySitholeReferenceFixture } from "@/lib/templates/reference/kennedy-sithole.fixture";
import type { Tables } from "@/lib/database/types";

function partsFromPersistPayload(
  payload: ReturnType<typeof documentToPersistPayload>,
  userId = "00000000-0000-4000-8000-000000000001",
): CvDocumentParts {
  const now = new Date().toISOString();
  const cv = {
    ...(payload.cvUpdate as Tables<"cvs">),
    id: payload.cvUpdate.id!,
    user_id: userId,
    title: payload.cvUpdate.title!,
    template_key: payload.cvUpdate.template_key ?? "modern",
    template_id: payload.cvUpdate.template_id ?? null,
    status: payload.cvUpdate.status ?? "draft",
    target_role: payload.cvUpdate.target_role ?? null,
    target_industry: payload.cvUpdate.target_industry ?? null,
    language: payload.cvUpdate.language ?? "en",
    is_default: payload.cvUpdate.is_default ?? false,
    score: payload.cvUpdate.score ?? null,
    completion: payload.cvUpdate.completion ?? null,
    created_at: now,
    updated_at: payload.cvUpdate.updated_at ?? now,
  } satisfies Tables<"cvs">;

  return {
    cv,
    sections: payload.sections.map((row) => ({
      ...row,
      id: row.id!,
      cv_id: row.cv_id!,
      section_type: row.section_type!,
      title: row.title!,
      sort_order: row.sort_order ?? 0,
      is_visible: row.is_visible ?? true,
      content: row.content ?? "",
      created_at: now,
      updated_at: now,
    })),
    personal: {
      ...payload.personal,
      cv_id: payload.personal.cv_id!,
      photo_url: payload.personal.photo_url ?? null,
      given_name: payload.personal.given_name ?? null,
      family_name: payload.personal.family_name ?? null,
      full_name: payload.personal.full_name ?? null,
      professional_title: payload.personal.professional_title ?? null,
      use_as_headline: payload.personal.use_as_headline ?? true,
      email: payload.personal.email ?? null,
      phone: payload.personal.phone ?? null,
      address: payload.personal.address ?? null,
      post_code: payload.personal.post_code ?? null,
      city: payload.personal.city ?? null,
      location: payload.personal.location ?? null,
      drivers_license: payload.personal.drivers_license ?? null,
      linkedin: payload.personal.linkedin ?? null,
      portfolio: payload.personal.portfolio ?? null,
      social_links: payload.personal.social_links ?? [],
      date_of_birth: payload.personal.date_of_birth ?? null,
      place_of_birth: payload.personal.place_of_birth ?? null,
      gender: payload.personal.gender ?? null,
      nationality: payload.personal.nationality ?? null,
      civil_status: payload.personal.civil_status ?? null,
      custom_fields: payload.personal.custom_fields ?? [],
      field_visibility: payload.personal.field_visibility ?? {},
      created_at: now,
      updated_at: now,
    },
    summary: {
      cv_id: payload.summary.cv_id!,
      content: payload.summary.content ?? "",
      created_at: now,
      updated_at: now,
    },
    experiences: payload.experiences.map((row) => ({
      ...(row as Tables<"work_experiences">),
      id: row.id!,
      cv_id: row.cv_id!,
      created_at: now,
      updated_at: now,
    })),
    bullets: payload.bullets.map((row) => ({
      ...(row as Tables<"experience_bullets">),
      id: row.id!,
      experience_id: row.experience_id!,
      bullet_type: row.bullet_type!,
      content: row.content!,
      sort_order: row.sort_order ?? 0,
      created_at: now,
      updated_at: now,
    })),
    educations: payload.educations.map((row) => ({
      ...(row as Tables<"educations">),
      id: row.id!,
      cv_id: row.cv_id!,
      qualification_type: row.qualification_type!,
      sort_order: row.sort_order ?? 0,
      created_at: now,
      updated_at: now,
    })),
    subjects: payload.subjects.map((row) => ({
      ...(row as Tables<"education_subjects">),
      id: row.id!,
      education_id: row.education_id!,
      subject_name: row.subject_name!,
      grade: row.grade!,
      sort_order: row.sort_order ?? 0,
      created_at: now,
      updated_at: now,
    })),
    skills: payload.skills.map((row) => ({
      ...(row as Tables<"skills">),
      id: row.id!,
      cv_id: row.cv_id!,
      name: row.name!,
      category: row.category!,
      proficiency_level: row.proficiency_level ?? null,
      sort_order: row.sort_order ?? 0,
      created_at: now,
      updated_at: now,
    })),
    projects: payload.projects.map((row) => ({
      ...(row as Tables<"projects">),
      id: row.id!,
      cv_id: row.cv_id!,
      project_name: row.project_name!,
      description: row.description ?? null,
      technologies: row.technologies ?? [],
      project_url: row.project_url ?? null,
      repository_url: row.repository_url ?? null,
      image_url: row.image_url ?? null,
      sort_order: row.sort_order ?? 0,
      created_at: now,
      updated_at: now,
    })),
    certifications: payload.certifications.map((row) => ({
      ...(row as Tables<"certifications">),
      id: row.id!,
      cv_id: row.cv_id!,
      certification_name: row.certification_name!,
      sort_order: row.sort_order ?? 0,
      created_at: now,
      updated_at: now,
    })),
    languages: payload.languages.map((row) => ({
      ...(row as Tables<"languages">),
      id: row.id!,
      cv_id: row.cv_id!,
      language: row.language!,
      proficiency: row.proficiency ?? null,
      sort_order: row.sort_order ?? 0,
      created_at: now,
      updated_at: now,
    })),
    achievements: payload.achievements.map((row) => ({
      ...(row as Tables<"achievements">),
      id: row.id!,
      cv_id: row.cv_id!,
      title: row.title!,
      description: row.description ?? null,
      achievement_date: row.achievement_date ?? null,
      sort_order: row.sort_order ?? 0,
      created_at: now,
      updated_at: now,
    })),
    references: payload.references.map((row) => ({
      ...(row as Tables<"cv_references">),
      id: row.id!,
      cv_id: row.cv_id!,
      name: row.name!,
      relationship: row.relationship ?? null,
      contact: row.contact ?? null,
      sort_order: row.sort_order ?? 0,
      created_at: now,
      updated_at: now,
    })),
  };
}

describe("CV duplicate round-trip", () => {
  it("mints unique UUIDs for every entity on clone", () => {
    const clone = cloneDocumentWithNewIds(kennedySitholeReferenceFixture);
    expect(isUuid(clone.id)).toBe(true);
    expect(clone.id).not.toBe(kennedySitholeReferenceFixture.id);

    const allIds = [
      clone.id,
      ...clone.sections.map((s) => s.id),
      ...clone.experience.map((e) => e.id),
      ...clone.education.map((e) => e.id),
      ...clone.education.flatMap((e) =>
        "subjects" in e ? e.subjects.map((s) => s.id) : [],
      ),
      ...clone.skills.map((s) => s.id),
      ...clone.projects.map((p) => p.id),
      ...clone.certifications.map((c) => c.id),
      ...clone.achievements.map((a) => a.id),
      ...clone.references.map((r) => r.id),
    ];

    expect(allIds.every(isUuid)).toBe(true);
    expect(new Set(allIds).size).toBe(allIds.length);
  });

  it("preserves full Kennedy fixture content through clone → persist → assemble", () => {
    const source = ensureDocumentSections(kennedySitholeReferenceFixture);
    const clone = cloneDocumentWithNewIds({
      ...source,
      title: `${source.title} — Copy`,
    });

    const payload = documentToPersistPayload(clone, "user-1", 90);

    expect(payload.experiences).toHaveLength(source.experience.length);
    expect(payload.educations).toHaveLength(source.education.length);
    expect(payload.subjects.length).toBeGreaterThanOrEqual(8);
    expect(payload.skills).toHaveLength(source.skills.length);
    expect(payload.projects).toHaveLength(source.projects.length);
    expect(payload.certifications).toHaveLength(source.certifications.length);
    expect(payload.achievements).toHaveLength(source.achievements.length);
    expect(payload.references).toHaveLength(source.references.length);
    expect(payload.bullets.length).toBeGreaterThanOrEqual(9);

    const reassembled = assembleCvDocument(partsFromPersistPayload(payload));
    const parity = assertCvContentParity(source, reassembled);

    if (!parity.ok) {
      expect.fail(`Content missing after round-trip: ${parity.missing.join(", ")}`);
    }
  });

  it("keeps distinct ids when source rows share blank ids", () => {
    const messy = structuredClone(kennedySitholeReferenceFixture);
    messy.skills = messy.skills.map((skill) => ({ ...skill, id: "" }));
    if ("subjects" in messy.education[0]) {
      messy.education[0].subjects = messy.education[0].subjects.map((s) => ({
        ...s,
        id: "",
      }));
    }

    const clone = cloneDocumentWithNewIds(messy);
    const skillIds = clone.skills.map((s) => s.id);
    expect(new Set(skillIds).size).toBe(skillIds.length);
    expect(skillIds.every(isUuid)).toBe(true);

    const subjectIds =
      "subjects" in clone.education[0]
        ? clone.education[0].subjects.map((s) => s.id)
        : [];
    expect(new Set(subjectIds).size).toBe(subjectIds.length);
  });
});
