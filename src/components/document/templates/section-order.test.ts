import { describe, expect, it } from "vitest";
import type { CvDocument, CvSectionType } from "@/features/cv-editor/types";
import { getTemplateDefinition } from "@/lib/templates/definitions";
import type { TemplateRendererKey } from "@/lib/templates/definitions/types";
import { kennedySitholeReferenceFixture } from "@/lib/templates/reference/kennedy-sithole.fixture";
import { resolveCvDocumentStyle } from "@/components/document/resolve-document-style";
import { orderSectionsByDocument } from "@/components/document/templates/block-builder-utils";

const ALL_TEMPLATES: TemplateRendererKey[] = [
  "tpl_default",
  "tpl_0",
  "tpl_1",
  "tpl_2",
  "tpl_3",
  "tpl_4",
  "tpl_5",
];

const TIMELINE_TEMPLATES = new Set<TemplateRendererKey>(["tpl_2", "tpl_3", "tpl_5"]);

function blockIds(key: TemplateRendererKey, document: CvDocument) {
  const definition = getTemplateDefinition(key);
  const resolved = resolveCvDocumentStyle(
    "modern",
    definition.defaultCustomization,
    "a4",
    definition,
  );
  return definition
    .buildBlocks(document, {
      document,
      resolved,
      customization: definition.defaultCustomization,
      pageSize: "a4",
      mode: "preview",
    })
    .map((block) => block.id);
}

function firstIndex(ids: string[], prefix: string) {
  return ids.findIndex((id) => id.startsWith(prefix));
}

function moveSection(
  document: CvDocument,
  type: CvSectionType,
  beforeType: CvSectionType,
): CvDocument {
  const moving = document.sections.find((s) => s.type === type)!;
  const rest = document.sections.filter((s) => s !== moving);
  const target = rest.findIndex((s) => s.type === beforeType);
  rest.splice(target, 0, moving);
  return { ...document, sections: rest };
}

describe("orderSectionsByDocument", () => {
  it("follows the document rail and keeps derived sections after their source", () => {
    const doc = moveSection(kennedySitholeReferenceFixture, "skills", "experience");
    const order = orderSectionsByDocument(
      doc,
      ["education", "experience", "skills", "references", "qualities"] as const,
      { follows: { qualities: "skills" }, includeCustom: false },
    ).map((slot) => (slot.kind === "section" ? slot.type : "custom"));
    expect(order).toEqual([
      "skills",
      "qualities",
      "experience",
      "education",
      "references",
    ]);
  });
});

describe("templates follow the editor section order", () => {
  it.each(ALL_TEMPLATES)("%s swaps education and experience", (key) => {
    const [edu, exp] = TIMELINE_TEMPLATES.has(key)
      ? ["tl-edu-", "tl-exp-"]
      : ["section-education-", "section-experience-"];

    const experienceFirst = blockIds(key, kennedySitholeReferenceFixture);
    expect(firstIndex(experienceFirst, exp)).toBeGreaterThanOrEqual(0);
    expect(firstIndex(experienceFirst, exp)).toBeLessThan(
      firstIndex(experienceFirst, edu),
    );

    const educationFirst = blockIds(
      key,
      moveSection(kennedySitholeReferenceFixture, "education", "experience"),
    );
    expect(firstIndex(educationFirst, edu)).toBeLessThan(
      firstIndex(educationFirst, exp),
    );
  });

  it.each(ALL_TEMPLATES)("%s renders custom sections at their rail position", (key) => {
    const base = kennedySitholeReferenceFixture;
    const experienceIndex = base.sections.findIndex((s) => s.type === "experience");
    const doc: CvDocument = {
      ...base,
      sections: [
        ...base.sections.slice(0, experienceIndex),
        {
          id: "custom-volunteering",
          type: "custom",
          label: "Volunteering",
          visible: true,
          completion: 0,
          content: "<p>Weekend coding club mentor</p>",
        },
        ...base.sections.slice(experienceIndex),
      ],
    };
    const ids = blockIds(key, doc);
    const custom = TIMELINE_TEMPLATES.has(key) ? "tl-custom-" : "section-custom-";
    const exp = TIMELINE_TEMPLATES.has(key) ? "tl-exp-" : "section-experience-";
    expect(firstIndex(ids, custom)).toBeGreaterThanOrEqual(0);
    expect(firstIndex(ids, custom)).toBeLessThan(firstIndex(ids, exp));
  });

  it.each(["tpl_default", "tpl_4"] as const)(
    "%s orders the rail's skills and personal details",
    (key) => {
      const ids = blockIds(
        key,
        moveSection(kennedySitholeReferenceFixture, "skills", "personal"),
      );
      expect(firstIndex(ids, "sidebar-skills-title")).toBeLessThan(
        firstIndex(ids, "sidebar-personal-title"),
      );
    },
  );

  it("tpl_5 keeps a leading summary in the band and moves it otherwise", () => {
    expect(
      firstIndex(blockIds("tpl_5", kennedySitholeReferenceFixture), "tl-summary"),
    ).toBe(-1);

    const ids = blockIds(
      "tpl_5",
      moveSection(kennedySitholeReferenceFixture, "summary", "education"),
    );
    expect(firstIndex(ids, "tl-summary")).toBeGreaterThan(firstIndex(ids, "tl-exp-"));
    expect(firstIndex(ids, "tl-summary")).toBeLessThan(firstIndex(ids, "tl-edu-"));
  });

  it.each(["tpl_2", "tpl_3"] as const)(
    "%s places personal details and summary in rail order",
    (key) => {
      const ids = blockIds(
        key,
        moveSection(
          moveSection(kennedySitholeReferenceFixture, "personal", "references"),
          "summary",
          "references",
        ),
      );
      expect(firstIndex(ids, "form-personal-title")).toBeGreaterThan(
        firstIndex(ids, "tl-edu-"),
      );
      expect(firstIndex(ids, "form-summary-title")).toBeGreaterThan(
        firstIndex(ids, "form-personal-title"),
      );
    },
  );
});
