import type {
  CvDocument,
  CvSectionMeta,
  CvSectionType,
} from "@/features/cv-editor/types";
import type { ContentBlock } from "@/components/document/pagination/types";
import type { TemplateRenderContext } from "@/lib/templates/definitions/types";
import { groupedSkills } from "@/features/cv-editor/constants/skills";
import { isBlankHtml, sanitizeCvHtml } from "@/lib/cvs/sanitize-html";

const SECTION_LABELS: Record<CvSectionType, string> = {
  personal: "Contact",
  summary: "Summary",
  experience: "Experience",
  education: "Education",
  skills: "Skills",
  projects: "Projects",
  certifications: "Certifications",
  languages: "Languages",
  achievements: "Achievements",
  references: "References",
  custom: "Additional",
};

export function sectionVisible(document: CvDocument, type: CvSectionType): boolean {
  const meta = document.sections.find((s) => s.type === type);
  return meta?.visible ?? false;
}

export function sectionTitle(
  document: CvDocument,
  type: CvSectionType,
  fallback: string,
): string {
  return document.sections.find((s) => s.type === type)?.label?.trim() || fallback;
}

export type OrderedSectionSlot<T extends string> =
  | { kind: "section"; type: T }
  | { kind: "custom"; section: CvSectionMeta };

/**
 * Orders the sections a template renders by the editor's section rail
 * (`document.sections`), so dragging a section in the editor moves it on
 * every template. `templateOrder` only decides which sections the template
 * renders and breaks ties.
 *
 * `follows` maps a derived section onto the stored section it is built from
 * (e.g. Qualities → Skills) so it stays directly after it.
 */
export function orderSectionsByDocument<T extends string>(
  document: CvDocument,
  templateOrder: readonly T[],
  options: {
    follows?: Partial<Record<T, CvSectionType>>;
    includeCustom?: boolean;
  } = {},
): OrderedSectionSlot<T>[] {
  const follows: Partial<Record<T, CvSectionType>> = options.follows ?? {};
  const includeCustom = options.includeCustom ?? true;
  const rank = new Map<string, number>();
  document.sections.forEach((section, index) => {
    if (section.type !== "custom" && !rank.has(section.type)) {
      rank.set(section.type, index);
    }
  });

  const entries: { slot: OrderedSectionSlot<T>; rank: number; tie: number }[] =
    templateOrder.map((type, index) => ({
      slot: { kind: "section", type },
      rank: rank.get(follows[type] ?? type) ?? Number.MAX_SAFE_INTEGER,
      tie: index,
    }));

  if (includeCustom) {
    document.sections.forEach((section, index) => {
      if (section.type === "custom") {
        entries.push({ slot: { kind: "custom", section }, rank: index, tie: 0 });
      }
    });
  }

  return entries
    .sort((a, b) => a.rank - b.rank || a.tie - b.tie)
    .map((entry) => entry.slot);
}

export function splitHtmlBlocks(html: string): string[] {
  const sanitized = sanitizeCvHtml(html);
  if (isBlankHtml(sanitized)) return [];
  const parts = sanitized
    .split(/(?=<(?:p|li|h[1-6]|div|ul|ol|blockquote)\b)/i)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length ? parts : [sanitized];
}

export type BlockBuilderState = {
  seq: number;
  blocks: ContentBlock[];
};

export function createBlockBuilder(): BlockBuilderState {
  return { seq: 0, blocks: [] };
}

export function pushBlock(
  state: BlockBuilderState,
  block: Omit<ContentBlock, "height"> & { height?: number },
) {
  state.blocks.push({ ...block, height: block.height ?? 0 });
}

export function nextId(state: BlockBuilderState, prefix: string) {
  return `${prefix}-${state.seq++}`;
}

export function softSkillItems(document: CvDocument): string[] {
  const softGroup = groupedSkills(document).find(
    (g) => g.id === "soft" || g.label.toLowerCase().includes("soft"),
  );
  if (softGroup?.skills.length) {
    return softGroup.skills.map((s) => s.name);
  }
  return document.skills
    .filter((s) => s.category === "soft")
    .map((s) => s.name);
}

export function technicalSkillNames(document: CvDocument): string[] {
  return groupedSkills(document)
    .filter((g) => g.id !== "soft" && !g.label.toLowerCase().includes("soft"))
    .flatMap((g) => g.skills.map((s) => s.name));
}

export function allSkillNames(document: CvDocument): string[] {
  return document.skills.map((s) => s.name);
}

export { SECTION_LABELS };

export type BlockBuilderContext = TemplateRenderContext;
