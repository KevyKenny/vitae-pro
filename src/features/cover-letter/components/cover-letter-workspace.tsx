"use client";

import { JobInformationForm } from "@/features/cover-letter/components/job-information-form";
import { CoverLetterEditor } from "@/features/cover-letter/components/cover-letter-editor";

/**
 * Left workspace: optional context (company / job / CV) + letter editor.
 * Single scroll surface — mirrors CV editor workspace feel.
 */
export function CoverLetterWorkspace() {
  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-y-auto bg-paper-dim/40">
      <div className="mx-auto w-full max-w-3xl space-y-6 px-3 py-4 sm:space-y-8 sm:px-6 sm:py-6 md:px-8 md:py-7">
        <div>
          <h1 className="font-serif text-[1.25rem] font-semibold tracking-tight text-ink sm:text-[1.35rem]">
            Cover Letter Workspace
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Company, job, and CV details are optional. Write freely or generate with AI when you&apos;re ready.
          </p>
        </div>

        <JobInformationForm />
        <CoverLetterEditor />
      </div>
    </div>
  );
}
