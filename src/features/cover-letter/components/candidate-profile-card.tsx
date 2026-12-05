"use client";

import { useEffect, useState } from "react";
import { FileUser, Loader2 } from "lucide-react";
import { useCoverLetter } from "@/features/cover-letter/context/cover-letter-context";
import { getCvWithContent } from "@/lib/cvs";
import {
  experienceOrganization,
  experiencePrimaryTitle,
} from "@/features/cv-editor/components/experience/experience-helpers";
import type { ExperienceEntry } from "@/features/cv-editor/types";
import { cn } from "@/lib/utils";

type HighlightExperience = {
  id: string;
  title: string;
  company: string;
};

type AssociatedCvDetails = {
  cvId: string;
  summary: string;
  education: string[];
  experiences: HighlightExperience[];
};

/**
 * Shows skills / achievements / experience drawn from the associated CV only.
 * Never falls back to mock or hardcoded candidate data.
 */
export function CandidateProfileCard({ className }: { className?: string }) {
  const { document, updateCandidate } = useCoverLetter();
  const { candidate, cvId } = document;
  const [details, setDetails] = useState<AssociatedCvDetails | null>(null);
  const [failedCvId, setFailedCvId] = useState<string | null>(null);

  useEffect(() => {
    if (!cvId) return;

    let cancelled = false;

    void (async () => {
      try {
        const cv = await getCvWithContent(cvId);
        if (cancelled) return;

        const entries = (cv.experience ?? []) as ExperienceEntry[];
        const experiences: HighlightExperience[] = entries.map((entry) => ({
          id: entry.id,
          title: experiencePrimaryTitle(entry) || "Role",
          company: experienceOrganization(entry) || "",
        }));

        const education = (cv.education ?? [])
          .map((ed) => {
            const qualification =
              "qualificationType" in ed
                ? String(ed.qualificationType).replace(/-/g, " ")
                : "";
            let institution = "";
            if ("schoolName" in ed && typeof ed.schoolName === "string") {
              institution = ed.schoolName;
            } else if (
              "institutionName" in ed &&
              typeof ed.institutionName === "string"
            ) {
              institution = ed.institutionName;
            }
            return [qualification, institution].filter(Boolean).join(" · ");
          })
          .filter(Boolean);

        setDetails({
          cvId,
          summary: cv.summary?.trim() ?? "",
          education,
          experiences,
        });
        setFailedCvId(null);
      } catch {
        if (!cancelled) {
          setDetails(null);
          setFailedCvId(cvId);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [cvId]);

  if (!cvId) {
    return (
      <div
        className={cn(
          "rounded-[14px] border border-dashed border-border bg-surface-2/40 px-4 py-5 text-center",
          className,
        )}
      >
        <FileUser className="mx-auto size-8 text-muted-foreground/50" aria-hidden />
        <p className="mt-2 text-sm font-medium text-foreground">No CV associated</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Select a CV above to pull in your summary, skills, and experience. You can still write
          without one.
        </p>
      </div>
    );
  }

  const loading = details?.cvId !== cvId && failedCvId !== cvId;
  if (loading) {
    return (
      <div
        className={cn(
          "flex items-center justify-center gap-2 rounded-[14px] border border-border bg-surface px-4 py-8 text-sm text-muted-foreground",
          className,
        )}
      >
        <Loader2 className="size-4 animate-spin" aria-hidden />
        Loading CV details…
      </div>
    );
  }

  if (failedCvId === cvId || !details) {
    return (
      <div
        className={cn(
          "rounded-[14px] border border-border bg-surface px-4 py-5 text-center text-sm text-muted-foreground",
          className,
        )}
      >
        Could not load this CV. Try selecting it again.
      </div>
    );
  }

  const hasSkills = candidate.topSkills.length > 0;
  const hasAchievements = candidate.keyAchievements.length > 0;
  const hasExperience = details.experiences.length > 0;
  const hasSummary = Boolean(details.summary);
  const hasEducation = details.education.length > 0;
  const hasAnything =
    Boolean(candidate.name || candidate.currentRole) ||
    hasSkills ||
    hasAchievements ||
    hasExperience ||
    hasSummary ||
    hasEducation;

  if (!hasAnything) {
    return (
      <div
        className={cn(
          "rounded-[14px] border border-border bg-surface px-4 py-5 text-center text-sm text-muted-foreground",
          className,
        )}
      >
        This CV has little content yet. Add experience and skills in the CV editor to use them here.
      </div>
    );
  }

  function toggleExperience(id: string) {
    const current = candidate.highlightedExperienceIds;
    const next = current.includes(id)
      ? current.filter((x) => x !== id)
      : [...current, id].slice(0, 3);
    updateCandidate({ highlightedExperienceIds: next });
  }

  return (
    <div className={cn("rounded-[14px] border border-border bg-surface p-4 space-y-4", className)}>
      {(candidate.name || candidate.currentRole) && (
        <div>
          {candidate.name ? (
            <p className="text-sm font-semibold text-foreground">{candidate.name}</p>
          ) : null}
          {candidate.currentRole ? (
            <p className="text-xs text-muted-foreground">{candidate.currentRole}</p>
          ) : null}
        </div>
      )}

      {hasSummary ? (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Professional summary
          </p>
          <p className="mt-2 text-xs leading-relaxed text-foreground/90">
            {details.summary}
          </p>
        </div>
      ) : null}

      {hasSkills ? (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Top skills
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {candidate.topSkills.map((skill) => (
              <span
                key={skill}
                className="rounded-full bg-emerald/10 px-2.5 py-0.5 text-xs font-medium text-emerald"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {hasAchievements ? (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Key achievements
          </p>
          <ul className="mt-2 space-y-1.5">
            {candidate.keyAchievements.map((item) => (
              <li key={item} className="text-xs leading-relaxed text-foreground/90">
                • {item}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {hasEducation ? (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Education
          </p>
          <ul className="mt-2 space-y-1.5">
            {details.education.map((item) => (
              <li key={item} className="text-xs leading-relaxed text-foreground/90">
                • {item}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {hasExperience ? (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Experiences to highlight
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">Select up to 3 for AI generation.</p>
          <ul className="mt-2 space-y-1.5">
            {details.experiences.map((exp) => {
              const selected = candidate.highlightedExperienceIds.includes(exp.id);
              return (
                <li key={exp.id}>
                  <button
                    type="button"
                    onClick={() => toggleExperience(exp.id)}
                    className={cn(
                      "flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors min-h-11",
                      selected
                        ? "border-emerald bg-emerald/10"
                        : "border-border bg-surface-2/50 hover:bg-surface-2",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border text-[10px]",
                        selected
                          ? "border-emerald bg-emerald text-paper"
                          : "border-border",
                      )}
                      aria-hidden
                    >
                      {selected ? "✓" : ""}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-medium text-foreground">{exp.title}</span>
                      {exp.company ? (
                        <span className="block text-[11px] text-muted-foreground">{exp.company}</span>
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
