"use client";

import { useEffect, useState } from "react";
import { FileText, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useCoverLetter } from "@/features/cover-letter/context/cover-letter-context";
import { JobAnalysisCard } from "@/features/cover-letter/components/job-analysis-card";
import { CvTailorCard } from "@/features/cover-letter/components/cv-tailor-card";
import { CandidateProfileCard } from "@/features/cover-letter/components/candidate-profile-card";
import { EmptyState } from "@/components/shared/empty-state";
import { listUserCvs, type CvListItem } from "@/lib/cvs";
import { cn } from "@/lib/utils";

function OptionalBadge() {
  return (
    <span className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-ink-faint">
      Optional
    </span>
  );
}

export function JobInformationForm() {
  const {
    document,
    updateJob,
    setCvId,
    analyzing,
    analyzeJobDescription,
    generateLetter,
    generating,
    tailorCv,
    cvTailoring,
    cvTailorResult,
  } = useCoverLetter();
  const { job } = document;
  const descLen = job.jobDescription.length;
  const [cvs, setCvs] = useState<CvListItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    void listUserCvs()
      .then((items) => {
        if (!cancelled) setCvs(items);
      })
      .catch(() => {
        if (!cancelled) setCvs([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-6 sm:space-y-7">
      <section className="space-y-3 rounded-[14px] border border-line-strong bg-surface p-3 shadow-s sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[0.72rem] font-bold tracking-[0.04em] text-ink-faint uppercase">
            Company information
          </p>
          <OptionalBadge />
        </div>
        <p className="text-xs text-ink-soft">
          Personalize the recipient and company when you have them.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Company name" id="company">
            <Input
              id="company"
              value={job.companyName}
              onChange={(e) => updateJob({ companyName: e.target.value })}
              placeholder="Company name"
              className="h-11"
            />
          </Field>
          <Field label="Job title" id="title">
            <Input
              id="title"
              value={job.jobTitle}
              onChange={(e) => updateJob({ jobTitle: e.target.value })}
              placeholder="Role title"
              className="h-11"
            />
          </Field>
          <Field label="Hiring manager" id="hm">
            <Input
              id="hm"
              value={job.hiringManager}
              onChange={(e) => updateJob({ hiringManager: e.target.value })}
              placeholder="Hiring manager name"
              className="h-11"
            />
          </Field>
          <Field label="Company website" id="web">
            <Input
              id="web"
              value={job.companyWebsite}
              onChange={(e) => updateJob({ companyWebsite: e.target.value })}
              placeholder="company.com"
              className="h-11"
            />
          </Field>
          <Field label="Company location" id="loc" className="sm:col-span-2">
            <Input
              id="loc"
              value={job.companyLocation}
              onChange={(e) => updateJob({ companyLocation: e.target.value })}
              placeholder="City or Remote"
              className="h-11"
            />
          </Field>
        </div>
      </section>

      <section className="space-y-3 rounded-[14px] border border-line-strong bg-surface p-3 shadow-s sm:p-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[0.72rem] font-bold tracking-[0.04em] text-ink-faint uppercase">
              Job description
            </p>
            <OptionalBadge />
          </div>
          <span className="text-[0.7rem] text-ink-faint">{descLen} chars</span>
        </div>
        <p className="text-xs text-ink-soft">
          Paste a posting to tailor keywords and tone. Skip if you prefer to write freely.
        </p>
        {!job.jobDescription.trim() ? (
          <EmptyState
            icon={FileText}
            title="No job description"
            description="Optional — paste a posting so AI can extract skills and expectations."
            className="py-6 sm:py-8"
          />
        ) : null}
        <Textarea
          value={job.jobDescription}
          onChange={(e) => updateJob({ jobDescription: e.target.value })}
          placeholder="Paste the job description here..."
          rows={6}
          className="min-h-32 bg-paper text-[0.95rem] sm:min-h-36"
        />
        <Button
          type="button"
          variant="outline"
          shape="soft"
          className="h-11 w-full rounded-[8px]"
          disabled={analyzing || !job.jobDescription.trim()}
          onClick={analyzeJobDescription}
        >
          <Sparkles className="size-4" />
          Analyze job description
        </Button>
        <JobAnalysisCard analysis={document.analysis} loading={analyzing} />
        {document.cvId ? (
          <>
            <Button
              type="button"
              variant="outline"
              shape="soft"
              className="h-11 w-full rounded-[8px]"
              disabled={
                cvTailoring || !job.jobDescription.trim() || !document.cvId
              }
              onClick={tailorCv}
            >
              <Sparkles className="size-4" />
              Tailor linked CV to job
            </Button>
            <CvTailorCard result={cvTailorResult} loading={cvTailoring} />
          </>
        ) : null}
      </section>

      <section className="space-y-3 rounded-[14px] border border-line-strong bg-surface p-3 shadow-s sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[0.72rem] font-bold tracking-[0.04em] text-ink-faint uppercase">
            Associated CV
          </p>
          <OptionalBadge />
        </div>
        <p className="text-xs text-ink-soft">
          Link a CV to pull in your real summary, skills, and experience. Leave blank to write without one.
        </p>
        <Field label="Select CV" id="associated-cv">
          <Select
            value={document.cvId ?? "none"}
            onValueChange={(value) => setCvId(value === "none" ? null : value)}
          >
            <SelectTrigger id="associated-cv" className="h-11 rounded-[8px]">
              <SelectValue placeholder="No CV attached" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No CV attached</SelectItem>
              {cvs.map((cv) => (
                <SelectItem key={cv.id} value={cv.id}>
                  {cv.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <CandidateProfileCard />
      </section>

      <Button
        type="button"
        shape="soft"
        className="h-12 w-full rounded-[10px]"
        disabled={generating}
        onClick={() => generateLetter()}
      >
        <Sparkles className="size-4" />
        {generating ? "Generating…" : "Generate with AI"}
      </Button>
    </div>
  );
}

function Field({
  label,
  id,
  children,
  className,
}: {
  label: string;
  id: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}
