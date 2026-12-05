"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { CvDocumentView } from "@/components/document";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import type { CvDocument } from "@/features/cv-editor/types";
import { CreateCvLink } from "@/features/landing/components/create-cv-link";
import type { TemplateCustomization } from "@/features/templates/types";
import { APP_NAME } from "@/lib/constants/navigation";

export function SharedCvView({
  document,
  customization,
  isOwner,
  editHref,
}: {
  document: CvDocument;
  customization: TemplateCustomization | null;
  isOwner: boolean;
  editHref: string;
}) {
  return (
    <div className="min-h-dvh bg-[linear-gradient(180deg,#f7f8f6_0%,#eef1ee_48%,#f7f8f6_100%)]">
      <header className="sticky top-0 z-20 border-b border-line/80 bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo href="/" compact />
          {isOwner ? (
            <Button asChild shape="soft" className="rounded-[8px]">
              <Link href={editHref}>Edit this CV</Link>
            </Button>
          ) : (
            <Button asChild shape="soft" className="rounded-[8px]">
              <CreateCvLink>Create my CV</CreateCvLink>
            </Button>
          )}
        </div>
      </header>

      {!isOwner ? (
        <div className="border-b border-emerald/20 bg-emerald text-paper">
          <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-semibold tracking-tight">
                <Sparkles className="size-4 shrink-0" aria-hidden />
                This CV was built with {APP_NAME}
              </p>
              <p className="mt-1 text-sm text-paper/80">
                You&apos;re viewing a shared, read-only copy. Create your own
                professional CV in a few guided steps — free to start.
              </p>
            </div>
            <Button
              asChild
              size="lg"
              shape="soft"
              className="h-11 shrink-0 bg-paper text-emerald hover:bg-paper/90"
            >
              <CreateCvLink className="inline-flex items-center gap-2">
                Build my CV
                <ArrowRight className="size-4" aria-hidden />
              </CreateCvLink>
            </Button>
          </div>
        </div>
      ) : (
        <div className="border-b border-line bg-paper">
          <div className="mx-auto max-w-5xl px-4 py-3 text-sm text-ink-soft sm:px-6">
            You&apos;re the owner. Visitors see this page as read-only with a
            prompt to create their own CV.
          </div>
        </div>
      )}

      <main className="mx-auto max-w-5xl px-3 py-6 sm:px-6 sm:py-10">
        <div className="overflow-hidden rounded-[14px] border border-line bg-white shadow-s">
          <CvDocumentView
            document={document}
            customization={customization}
            mode="preview"
            shell
          />
        </div>
      </main>

      {!isOwner ? (
        <section className="mx-auto max-w-5xl px-4 pb-12 sm:px-6 sm:pb-16">
          <div className="rounded-[18px] border border-emerald/20 bg-emerald px-5 py-10 text-center text-paper shadow-m sm:px-10 sm:py-12">
            <h2 className="font-serif text-[1.65rem] font-semibold tracking-tight sm:text-3xl">
              Ready to create your CV?
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-paper/80 sm:text-base">
              Pick a template, fill in your details, and download a polished CV
              — the same flow that produced this document.
            </p>
            <ol className="mx-auto mt-6 grid max-w-lg gap-2 text-left text-sm text-paper/90 sm:grid-cols-3 sm:gap-3">
              {[
                "1. Sign up free",
                "2. Choose a template",
                "3. Edit & download",
              ].map((step) => (
                <li
                  key={step}
                  className="rounded-[10px] border border-paper/15 bg-paper/10 px-3 py-2.5 text-center font-medium"
                >
                  {step}
                </li>
              ))}
            </ol>
            <Button
              asChild
              size="lg"
              shape="soft"
              className="mt-6 h-12 w-full bg-paper text-emerald hover:bg-paper/90 sm:w-auto sm:min-w-[220px]"
            >
              <CreateCvLink>Create My CV</CreateCvLink>
            </Button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
