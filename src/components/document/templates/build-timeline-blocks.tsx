"use client";

import { Fragment, type ReactNode } from "react";

import type { BlockKind, ContentBlock } from "@/components/document/pagination/types";
import { DocResolvedLink } from "@/components/document/document-links";
import {
  createBlockBuilder,
  nextId,
  orderSectionsByDocument,
  pushBlock,
  sectionTitle,
  sectionVisible,
  softSkillItems,
  splitHtmlBlocks,
  technicalSkillNames,
  SECTION_LABELS,
  type BlockBuilderState,
} from "@/components/document/templates/block-builder-utils";
import {
  DocExternalLinkIcon,
  DocSubjectTableHeader,
  DocSubjectTableRow,
  educationEntryParts,
  experienceHeadingParts,
  shortenDateLabel,
} from "@/components/document/templates/entries";
import {
  chunkItems,
  DocTwoColGrid,
} from "@/components/document/templates/primitives";
import { WholeWords } from "@/components/document/templates/whole-words";
import { experienceBulletLines } from "@/features/cv-editor/components/experience/experience-preview";
import type { CvDocument, CvSectionType } from "@/features/cv-editor/types";
import {
  formatEducationDateLabel,
  parseEducationDateParts,
} from "@/lib/cvs/education-dates";
import { isBlankHtml } from "@/lib/cvs/sanitize-html";
import { cn } from "@/lib/utils";

/**
 * Timeline layout used by `Timeline` / `tpl_5` (templates-layout/template-1.pdf).
 *
 * Every block is a row: a fixed-width aside holding the section heading or the
 * entry date, and a body column separated by the page's vertical rule. Rows are
 * individually packed so an entry can split across pages while its date stays
 * with the first fragment.
 */

type RowSpec = {
  key: string;
  kind: BlockKind;
  aside?: ReactNode;
  /** Draws the accent square straddling the vertical rule. */
  marker?: boolean;
  groupId?: string;
  keepWithNext?: boolean;
  /** Opens a new item, so it takes the inter-entry gap. */
  lead?: boolean;
  body?: ReactNode;
};

export type TimelineBlockOptions = {
  /**
   * Sections this template renders. Their order follows the editor's section
   * rail; this list only breaks ties.
   */
  sectionOrder?: TimelineSection[];
  /**
   * Template-owned rendering for a section, emitted at its rail position.
   * Return `false` to fall back to the built-in timeline rendering.
   */
  sectionRenderers?: Partial<
    Record<TimelineSection, (state: BlockBuilderState) => boolean | void>
  >;
  preferTemplateLabels?: boolean;
  /** Compact (tpl_5) draws a square on the rule; the form layout does not. */
  showMarkers?: boolean;
  /** Two-up skill names instead of a middot keyword run. */
  skillsAsGrid?: boolean;
  /**
   * Undated sections (skills, qualities, references, …) span the full
   * content width instead of hanging the heading in the date rail.
   */
  undatedFullWidth?: boolean;
  /** Put project names in the body column under a rail heading (form layout). */
  datedProjects?: boolean;
};

export function TimelineRow({
  aside,
  marker,
  children,
  variant,
}: {
  aside?: ReactNode;
  marker?: boolean;
  children?: ReactNode;
  /** `lead` opens an entry, `tight` carries an undated section's heading. */
  variant?: "lead" | "tight" | "heading";
}) {
  return (
    <div className={cn("tpl-tl-row", variant && `tpl-tl-row--${variant}`)}>
      <div className="tpl-tl-aside">{aside}</div>
      <div className="tpl-tl-main">
        {marker ? <span className="tpl-tl-marker" aria-hidden /> : null}
        {children}
      </div>
    </div>
  );
}

function TimelineHeading({ title }: { title: string }) {
  return <h2 className="tpl-tl-heading">{title}</h2>;
}

/**
 * Emits a section. Dated sections get a heading row of their own so the entry
 * dates line up underneath it; undated sections hang the heading in the aside
 * of their first row, matching the reference's tighter spacing.
 */
function labeled(
  document: CvDocument,
  type: CvSectionType,
  preferred: string,
  preferTemplateLabels: boolean,
) {
  return preferTemplateLabels
    ? preferred
    : sectionTitle(document, type, preferred);
}

function appendSection(
  state: BlockBuilderState,
  options: {
    heading: string;
    dated: boolean;
    rows: RowSpec[];
    showMarkers: boolean;
    undatedFullWidth: boolean;
  },
) {
  const { heading, dated, rows, showMarkers, undatedFullWidth } = options;
  if (rows.length === 0) return;

  if (dated) {
    pushBlock(state, {
      id: nextId(state, "tl-heading"),
      kind: "section-title",
      region: "main",
      orphanGuard: true,
      keepWithNext: true,
      render: () => (
        <TimelineRow
          aside={<TimelineHeading title={heading} />}
          variant="heading"
        />
      ),
    });
  }

  rows.forEach((row, index) => {
    const withHeading = !dated && index === 0;
    pushBlock(state, {
      id: nextId(state, row.key),
      kind: row.kind,
      region: "main",
      groupId: row.groupId,
      orphanGuard: withHeading || undefined,
      keepWithNext: row.keepWithNext,
      render: () =>
        undatedFullWidth && !dated ? (
          <div
            className={cn(
              "tpl-tl-stack",
              row.lead && !withHeading && "tpl-tl-stack--lead",
            )}
          >
            {withHeading ? <TimelineHeading title={heading} /> : null}
            {row.body}
          </div>
        ) : (
          <TimelineRow
            aside={
              withHeading ? <TimelineHeading title={heading} /> : row.aside
            }
            marker={showMarkers && Boolean(row.marker)}
            variant={withHeading ? "tight" : row.lead ? "lead" : undefined}
          >
            {row.body}
          </TimelineRow>
        ),
    });
  });
}

function EntryHead({
  title,
  org,
  orgTone = "accent",
  orgInline = false,
  href,
  badges,
}: {
  title: string;
  org?: string;
  /** Projects set their strapline as body copy rather than an accent heading. */
  orgTone?: "accent" | "ink";
  /** Put the org/body on the same line, immediately after the title. */
  orgInline?: boolean;
  /** Renders an open-in-new-tab affordance directly after the title. */
  href?: string;
  /** Muted chips trailing the title, e.g. a project's stack. */
  badges?: string[];
}) {
  const trimmedHref = href?.trim();
  const chips = badges?.filter((badge) => badge.trim()) ?? [];
  const orgText = org?.trim();
  const orgClass = cn(
    "tpl-tl-org",
    orgTone === "ink" && "tpl-tl-org--ink",
    orgInline && "tpl-tl-org--inline",
  );
  return (
    <>
      {title ? (
        <p className="tpl-tl-title">
          <WholeWords text={title} />
          {trimmedHref ? (
            <DocResolvedLink
              raw={trimmedHref}
              className="tpl-tl-open"
              kind="web"
            >
              <DocExternalLinkIcon />
              <span className="sr-only">Open {title}</span>
            </DocResolvedLink>
          ) : null}
          {orgInline && orgText ? (
            <span className={orgClass}>
              {" "}
              <WholeWords text={orgText} />
            </span>
          ) : null}
          {chips.map((badge) => (
            <span key={badge} className="tpl-tl-badge">
              {badge}
            </span>
          ))}
        </p>
      ) : null}
      {!orgInline && orgText ? (
        <p className={orgClass}>
          <WholeWords text={orgText} />
        </p>
      ) : null}
    </>
  );
}

function Bullet({ text }: { text: string }) {
  return (
    <ul className="tpl-tl-bullets">
      <li>
        <WholeWords text={text} />
      </li>
    </ul>
  );
}

/**
 * Technical skills read as a wrapped keyword line so the section closes in two
 * or three rows. The separator carries a leading no-break space so a line can
 * only ever break after it, never onto a stranded bullet.
 */
function SkillFlow({ items }: { items: string[] }) {
  return (
    <p className="tpl-tl-skills">
      {items.map((item, index) => (
        <Fragment key={item}>
          {item}
          {index < items.length - 1 ? (
            <span className="tpl-tl-skills-sep">{"\u00a0\u00b7 "}</span>
          ) : null}
        </Fragment>
      ))}
    </p>
  );
}

/**
 * `qualities` is not a stored section: the reference splits soft skills out of
 * Skills into their own square-bulleted block, which `softSkillItems` already
 * models for the other templates.
 */
export type TimelineSection = CvSectionType | "qualities";

const DEFAULT_ORDER: TimelineSection[] = [
  "education",
  "experience",
  "skills",
  "references",
  "qualities",
  "certifications",
  "languages",
  "achievements",
  "projects",
];

export function buildTimelineBlocks(
  document: CvDocument,
  options: TimelineBlockOptions = {},
): ContentBlock[] {
  const state = createBlockBuilder();
  const order = options.sectionOrder ?? DEFAULT_ORDER;
  const preferLabels = Boolean(options.preferTemplateLabels);
  const showMarkers = options.showMarkers !== false;
  const skillsAsGrid = Boolean(options.skillsAsGrid);
  const undatedFullWidth = Boolean(options.undatedFullWidth);
  const datedProjects = Boolean(options.datedProjects);
  const addSection = (
    opts: Pick<Parameters<typeof appendSection>[1], "heading" | "dated" | "rows">,
  ) => appendSection(state, { ...opts, showMarkers, undatedFullWidth });

  const slots = orderSectionsByDocument(document, order, {
    follows: { qualities: "skills" },
  });

  for (const slot of slots) {
    if (slot.kind === "custom") {
      const section = slot.section;
      if (!section.visible) continue;
      if (!section.content?.trim() || isBlankHtml(section.content)) continue;
      addSection({
        heading: section.label || SECTION_LABELS.custom,
        dated: false,
        rows: splitHtmlBlocks(section.content).map((part, index) => ({
          key: `tl-custom-${section.id}-${index}`,
          kind: "custom-html" as const,
          body: (
            <div
              className="tpl-tl-html"
              dangerouslySetInnerHTML={{ __html: part }}
            />
          ),
        })),
      });
      continue;
    }

    const type = slot.type;
    const override = options.sectionRenderers?.[type];
    if (override && override(state) !== false) continue;

    switch (type) {
      case "summary": {
        const summary = document.summary?.trim();
        if (!sectionVisible(document, "summary") || !summary) break;
        addSection({
          heading: labeled(
            document,
            "summary",
            SECTION_LABELS.summary,
            preferLabels,
          ),
          dated: false,
          rows: [
            {
              key: "tl-summary",
              kind: "paragraph",
              body: (
                <div className="tpl-tl-html">
                  <p>{summary}</p>
                </div>
              ),
            },
          ],
        });
        break;
      }

      case "education": {
        if (!sectionVisible(document, "education")) break;
        const rows: RowSpec[] = [];
        for (const entry of document.education) {
          const parts = educationEntryParts(entry);
          rows.push({
            key: `tl-edu-${entry.id}`,
            kind: "education-entry",
            groupId: entry.id,
            marker: true,
            lead: true,
            keepWithNext:
              parts.bullets.length > 0 ||
              Boolean(parts.descriptionHtml) ||
              parts.subjects.length > 0 ||
              Boolean(parts.verificationUrl),
            aside: parts.date ? (
              <p className="tpl-tl-date">{shortenDateLabel(parts.date)}</p>
            ) : undefined,
            body: <EntryHead title={parts.title} org={parts.subtitle} />,
          });
          if (parts.descriptionHtml) {
            splitHtmlBlocks(parts.descriptionHtml).forEach((part, index) => {
              rows.push({
                key: `tl-edu-d-${entry.id}-${index}`,
                kind: "education-table-row",
                groupId: entry.id,
                keepWithNext:
                  parts.bullets.length > 0 ||
                  parts.subjects.length > 0 ||
                  Boolean(parts.verificationUrl),
                body: (
                  <div
                    className="tpl-tl-html"
                    dangerouslySetInnerHTML={{ __html: part }}
                  />
                ),
              });
            });
          }
          parts.bullets.forEach((bullet, index) => {
            rows.push({
              key: `tl-edu-b-${entry.id}-${index}`,
              kind: "education-table-row",
              groupId: entry.id,
              keepWithNext:
                index < parts.bullets.length - 1 ||
                parts.subjects.length > 0 ||
                Boolean(parts.verificationUrl),
              body: <Bullet text={bullet} />,
            });
          });
          if (parts.subjects.length > 0) {
            rows.push({
              key: `tl-edu-th-${entry.id}`,
              kind: "education-table-header",
              groupId: entry.id,
              keepWithNext: true,
              body: <DocSubjectTableHeader variant="tpl" />,
            });
            parts.subjects.forEach((subject, index) => {
              rows.push({
                key: `tl-edu-tr-${entry.id}-${subject.id}`,
                kind: "education-table-row",
                groupId: entry.id,
                keepWithNext:
                  index < parts.subjects.length - 1 ||
                  Boolean(parts.verificationUrl),
                body: (
                  <DocSubjectTableRow
                    name={subject.name}
                    grade={subject.grade}
                    variant="tpl"
                  />
                ),
              });
            });
          }
          if (parts.verificationUrl) {
            rows.push({
              key: `tl-edu-v-${entry.id}`,
              kind: "education-table-row",
              groupId: entry.id,
              body: (
                <p className="tpl-tl-meta">
                  <DocResolvedLink
                    raw={parts.verificationUrl}
                    className="tpl-tl-link"
                  />
                </p>
              ),
            });
          }
        }
        addSection({
          heading: labeled(
            document,
            "education",
            SECTION_LABELS.education,
            preferLabels,
          ),
          dated: true,
          rows,
        });
        break;
      }

      case "experience": {
        if (!sectionVisible(document, "experience")) break;
        const rows: RowSpec[] = [];
        for (const entry of document.experience) {
          const parts = experienceHeadingParts(entry);
          const org =
            ("company" in entry && entry.company?.trim()) ||
            ("organization" in entry && entry.organization?.trim()) ||
            ("clientName" in entry && entry.clientName?.trim()) ||
            parts.subtitle;
          const bullets = experienceBulletLines(entry);
          rows.push({
            key: `tl-exp-${entry.id}`,
            kind: "experience-header",
            groupId: entry.id,
            marker: true,
            lead: true,
            keepWithNext: bullets.length > 0,
            aside: parts.date ? (
              <p className="tpl-tl-date">{shortenDateLabel(parts.date)}</p>
            ) : undefined,
            body: <EntryHead title={parts.title} org={org || undefined} />,
          });
          bullets.forEach((bullet, index) => {
            rows.push({
              key: `tl-exp-b-${entry.id}-${index}`,
              kind: "experience-bullet",
              groupId: entry.id,
              body: <Bullet text={bullet} />,
            });
          });
        }
        addSection({
          heading: labeled(
            document,
            "experience",
            SECTION_LABELS.experience,
            preferLabels,
          ),
          dated: true,
          rows,
        });
        break;
      }

      case "skills": {
        if (!sectionVisible(document, "skills")) break;
        const technical = technicalSkillNames(document);
        addSection({
          heading: labeled(
            document,
            "skills",
            SECTION_LABELS.skills,
            preferLabels,
          ),
          dated: false,
          rows: skillsAsGrid
            ? chunkItems(technical, 2).map((pair, index) => ({
                key: `tl-skill-${index}`,
                kind: "skills-group" as const,
                lead: true,
                body: <DocTwoColGrid cells={pair} variant="skill" />,
              }))
            : chunkItems(technical, 24).map((group, index) => ({
                key: `tl-skill-${index}`,
                kind: "skills-group" as const,
                body: <SkillFlow items={group} />,
              })),
        });
        break;
      }

      case "qualities": {
        if (!sectionVisible(document, "skills")) break;
        addSection({
          heading: "Qualities",
          dated: false,
          rows: chunkItems(softSkillItems(document), 2).map((pair, index) => ({
            key: `tl-quality-${index}`,
            kind: "skills-group",
            lead: true,
            body: <DocTwoColGrid cells={pair} variant="quality" />,
          })),
        });
        break;
      }

      case "references": {
        if (!sectionVisible(document, "references")) break;
        addSection({
          heading: labeled(
            document,
            "references",
            SECTION_LABELS.references,
            preferLabels,
          ),
          dated: false,
          rows: document.references.map((ref) => ({
            key: `tl-ref-${ref.id}`,
            kind: "reference" as const,
            groupId: ref.id,
            lead: true,
            body: (
              <>
                <EntryHead title={ref.name} org={ref.relationship} />
                {ref.contact ? (
                  <p className="tpl-tl-meta">{ref.contact}</p>
                ) : null}
              </>
            ),
          })),
        });
        break;
      }

      case "certifications": {
        if (!sectionVisible(document, "certifications")) break;
        addSection({
          heading: labeled(
            document,
            "certifications",
            "Certificates",
            preferLabels,
          ),
          dated: true,
          rows: document.certifications.map((cert) => {
            const { month, year } = parseEducationDateParts(cert.date);
            const dateLabel = formatEducationDateLabel(month, year, cert.date);
            return {
              key: `tl-cert-${cert.id}`,
              kind: "cert" as const,
              groupId: cert.id,
              marker: true,
              lead: true,
              aside: dateLabel ? (
                <p className="tpl-tl-date">{shortenDateLabel(dateLabel)}</p>
              ) : undefined,
              body: (
                <EntryHead
                  title={cert.name}
                  org={cert.provider}
                  orgTone="ink"
                  orgInline
                  href={cert.credentialUrl}
                />
              ),
            };
          }),
        });
        break;
      }

      case "languages": {
        if (!sectionVisible(document, "languages")) break;
        const labels = document.languages.map((lang) =>
          lang.proficiency ? `${lang.name} (${lang.proficiency})` : lang.name,
        );
        addSection({
          heading: labeled(
            document,
            "languages",
            SECTION_LABELS.languages,
            preferLabels,
          ),
          dated: false,
          rows: chunkItems(labels, 2).map((pair, index) => ({
            key: `tl-lang-${index}`,
            kind: "skills-group",
            lead: true,
            body: <DocTwoColGrid cells={pair} variant="skill" />,
          })),
        });
        break;
      }

      case "achievements": {
        if (!sectionVisible(document, "achievements")) break;
        addSection({
          heading: labeled(
            document,
            "achievements",
            SECTION_LABELS.achievements,
            preferLabels,
          ),
          dated: false,
          rows: document.achievements.map((item) => ({
            key: `tl-ach-${item.id}`,
            kind: "achievement" as const,
            groupId: item.id,
            lead: true,
            body: (
              <Bullet
                text={[item.title, item.description]
                  .map((part) => part?.trim())
                  .filter(Boolean)
                  .join(" — ")}
              />
            ),
          })),
        });
        break;
      }

      case "projects": {
        if (!sectionVisible(document, "projects")) break;
        addSection({
          heading: labeled(document, "projects", "PROJECTS", preferLabels),
          dated: datedProjects,
          rows: document.projects.map((project) => ({
            key: `tl-proj-${project.id}`,
            kind: "project" as const,
            groupId: project.id,
            marker: true,
            lead: true,
            body: (
              <EntryHead
                title={project.name}
                org={project.description}
                orgTone="ink"
                href={project.link}
                badges={project.technologies}
              />
            ),
          })),
        });
        break;
      }

      default:
        break;
    }
  }

  return state.blocks;
}
