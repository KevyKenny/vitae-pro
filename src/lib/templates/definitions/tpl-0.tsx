"use client";

import type { CvDocument } from "@/features/cv-editor/types";
import type { TemplateDefinition } from "@/lib/templates/definitions/types";
import { createTemplateDefaultCustomization } from "@/lib/templates/definitions/defaults";
import { buildMainSectionBlocks } from "@/components/document/templates/build-section-blocks";
import { renderSidebarTemplatePage } from "@/components/document/templates/render-pages";
import {
  buildContactIconItems,
  buildPersonalContactItems,
  DocIconContactRow,
  DocSectionHeading,
} from "@/components/document/templates/primitives";
import {
  createBlockBuilder,
  nextId,
  orderSectionsByDocument,
  pushBlock,
  softSkillItems,
  type BlockBuilderState,
} from "@/components/document/templates/block-builder-utils";
import { groupedSkills } from "@/features/cv-editor/constants/skills";

/**
 * Full-bleed charcoal header: white name + muted icon contacts (email / phone / location).
 * Matched to templates-layout/template-2.pdf.
 */
function ContrastHeader({ document }: { document: CvDocument }) {
  const allowed = new Set(
    buildPersonalContactItems(document.personal)
      .filter(
        (item) =>
          item.kind === "email" ||
          item.kind === "phone" ||
          item.kind === "location",
      )
      .map((item) => item.label),
  );
  const items = buildContactIconItems(document.personal).filter((item) =>
    allowed.has(item.label),
  );

  return (
    <header className="tpl-0-header">
      <h1 className="tpl-0-name">{document.personal.fullName}</h1>
      {items.length > 0 ? (
        <DocIconContactRow items={items} inline className="tpl-0-contacts" />
      ) : null}
    </header>
  );
}

/**
 * Right rail: Personal details (meta), Skills (flat list), Qualities (squares),
 * in editor rail order. Email / phone / address live in the header, not here.
 */
function buildContrastRailBlocks(document: CvDocument) {
  const state = createBlockBuilder();
  const emitters = {
    personal: () => appendContrastPersonal(state, document),
    skills: () => appendContrastSkills(state, document),
    qualities: () => appendContrastQualities(state, document),
  };
  for (const slot of orderSectionsByDocument(
    document,
    ["personal", "skills", "qualities"] as const,
    { follows: { qualities: "skills" }, includeCustom: false },
  )) {
    if (slot.kind === "section") emitters[slot.type]();
  }
  return state.blocks;
}

function appendContrastPersonal(state: BlockBuilderState, document: CvDocument) {
  const headerKinds = new Set(["email", "phone", "location"]);
  const headerLabels = new Set(
    buildPersonalContactItems(document.personal)
      .filter((item) => headerKinds.has(item.kind))
      .map((item) => item.label),
  );
  const metaItems = buildContactIconItems(document.personal).filter(
    (item) => !headerLabels.has(item.label),
  );

  if (metaItems.length > 0) {
    pushBlock(state, {
      id: nextId(state, "contrast-personal-title"),
      kind: "section-title",
      region: "sidebar",
      keepWithNext: true,
      render: () => (
        <DocSectionHeading title="Personal details" variant="plain" />
      ),
    });
    metaItems.forEach((item, index) => {
      pushBlock(state, {
        id: nextId(state, `contrast-personal-${index}`),
        kind: "paragraph",
        region: "sidebar",
        render: () => (
          <div className="tpl-sidebar-contact-item">
            <span className="tpl-sidebar-contact-icon">{item.icon}</span>
            {item.href ? (
              <a
                href={item.href}
                target={
                  item.href.startsWith("http://") ||
                  item.href.startsWith("https://")
                    ? "_blank"
                    : undefined
                }
                rel={
                  item.href.startsWith("http://") ||
                  item.href.startsWith("https://")
                    ? "noopener noreferrer"
                    : undefined
                }
              >
                {item.label}
              </a>
            ) : (
              <span>{item.label}</span>
            )}
          </div>
        ),
      });
    });
  }
}

function appendContrastSkills(state: BlockBuilderState, document: CvDocument) {
  const skillNames = groupedSkills(document)
    .filter((group) => !group.label.toLowerCase().includes("soft"))
    .flatMap((group) =>
      group.skills.map((skill) => skill.name).filter(Boolean),
    );

  if (skillNames.length > 0) {
    pushBlock(state, {
      id: nextId(state, "contrast-skills-title"),
      kind: "section-title",
      region: "sidebar",
      keepWithNext: true,
      render: () => <DocSectionHeading title="Skills" variant="plain" />,
    });
    skillNames.forEach((name, index) => {
      pushBlock(state, {
        id: nextId(state, `contrast-skill-${index}`),
        kind: "skills-group",
        region: "sidebar",
        render: () => <p className="tpl-skill-line">{name}</p>,
      });
    });
  }
}

function appendContrastQualities(state: BlockBuilderState, document: CvDocument) {
  const qualities = softSkillItems(document);
  if (qualities.length > 0) {
    pushBlock(state, {
      id: nextId(state, "contrast-qualities-title"),
      kind: "section-title",
      region: "sidebar",
      keepWithNext: true,
      render: () => <DocSectionHeading title="Qualities" variant="plain" />,
    });
    qualities.forEach((quality, index) => {
      pushBlock(state, {
        id: nextId(state, `contrast-quality-${index}`),
        kind: "paragraph",
        region: "sidebar",
        render: () => <p className="tpl-quality-item">{quality}</p>,
      });
    });
  }
}

/**
 * Contrast — visual parity with templates-layout/template-2.pdf.
 *
 * Internal id `tpl_0` is kept so existing saved CVs that selected
 * "Classic Sidebar (Plain)" keep rendering without migration.
 */
export const tpl0Definition: TemplateDefinition = {
  id: "tpl_0",
  slug: "tpl_0",
  name: "Contrast",
  description:
    "Dark charcoal header with a white two-column body — high-contrast layout matched to template-2.pdf.",
  version: 2,
  layoutFamily: "sidebar",
  pageSize: "a4",
  defaultCustomization: createTemplateDefaultCustomization("tpl_0"),
  fonts: {
    body: "var(--font-inter), Inter, system-ui, sans-serif",
    heading: "var(--font-inter), Inter, system-ui, sans-serif",
  },
  cssClass: "tpl-0",
  // template-2.pdf: 25pt margins on every edge.
  pagePaddingRatio: { x: 1, y: 1 },
  // Full-bleed header band on page one (~100pt including bottom gap).
  contentHeightReserve: 140,
  buildBlocks(document: CvDocument, ctx) {
    return [
      ...buildContrastRailBlocks(document),
      ...buildMainSectionBlocks(document, ctx, {
        region: "main",
        entryStyle: "date-right",
        sectionHeadingVariant: "plain",
        preferTemplateLabels: true,
        summaryLabel: "Summary",
        educationLabel: "Education",
        experienceLabel: "Experience",
        referencesLabel: "References",
        certificationsLabel: "Certificates",
        achievementsLabel: "Achievements",
        projectsLabel: "PROJECTS",
        projectsAsEntries: true,
        sectionOrder: [
          "summary",
          "education",
          "experience",
          "references",
          "certifications",
          "achievements",
          "projects",
        ],
        includeSkills: false,
      }),
    ];
  },
  renderPage(props) {
    return renderSidebarTemplatePage({
      ...props,
      definition: tpl0Definition,
      sidebarVariant: "plain",
      withIcons: false,
      mainHeader:
        props.pageIndex === 0 ? (
          <ContrastHeader document={props.ctx.document} />
        ) : null,
    });
  },
};
