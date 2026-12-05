"use client";

import { useState } from "react";
import { CoverLetterWorkspace } from "@/features/cover-letter/components/cover-letter-workspace";
import { CoverLetterPreview } from "@/features/cover-letter/components/cover-letter-preview";
import { CoverLetterToolbar } from "@/features/cover-letter/components/cover-letter-toolbar";
import { AIWritingPanel } from "@/features/cover-letter/components/ai-writing-panel";
import { useCoverLetter } from "@/features/cover-letter/context/cover-letter-context";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { MobileBottomBar } from "@/components/shared/mobile-bottom-bar";
import { Download, Eye, PencilLine, Sparkles } from "lucide-react";
import { useCoverLetterExport } from "@/features/export/hooks/use-cover-letter-export";
import { cn } from "@/lib/utils";

type MobilePane = "edit" | "preview";

/**
 * Two-pane cover letter editor: 45% workspace | 55% preview on desktop.
 * Mobile stacks vertically via Edit | Preview panes (workspace first).
 */
export function CoverLetterLayout() {
  const { setPreviewOpen, aiOpen, setAiOpen, document } = useCoverLetter();
  const [mobilePane, setMobilePane] = useState<MobilePane>("edit");
  const { downloadCoverLetterPdf, status: exportStatus } = useCoverLetterExport();

  function selectPane(pane: MobilePane) {
    setMobilePane(pane);
    setPreviewOpen(pane === "preview");
  }

  return (
    <div className="flex h-dvh min-w-0 flex-col bg-paper-dim">
      <CoverLetterToolbar onRequestPreview={() => selectPane("preview")} />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <main
          className={cn(
            "grid min-h-0 min-w-0 flex-1",
            "auto-rows-auto grid-cols-1 gap-0 overflow-hidden",
            "lg:grid-cols-[45fr_55fr] lg:grid-rows-1 lg:gap-4 lg:p-4",
          )}
        >
          <PanelShell
            className={cn(
              "min-h-0 lg:h-full",
              mobilePane !== "edit" && "hidden lg:flex",
              "pb-mobile-bar lg:pb-0",
            )}
          >
            <CoverLetterWorkspace />
          </PanelShell>

          <PanelShell
            id="cover-letter-preview-panel"
            className={cn(
              "min-h-0 bg-paper-dim lg:h-full",
              mobilePane !== "preview" && "hidden lg:flex",
            )}
          >
            <CoverLetterPreview className="h-full" />
          </PanelShell>
        </main>
      </div>

      <Sheet open={aiOpen} onOpenChange={setAiOpen}>
        <SheetContent
          side="right"
          className="w-full max-w-full p-0 sm:max-w-[400px] safe-pb"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>AI writing assistant</SheetTitle>
          </SheetHeader>
          <div className="h-full [&_aside]:w-full [&_aside]:border-l-0 [&_aside]:shadow-none">
            <AIWritingPanel />
          </div>
        </SheetContent>
      </Sheet>

      <MobileBottomBar>
        <Button
          type="button"
          variant={mobilePane === "edit" ? "primary" : "outline"}
          shape="soft"
          className="min-w-0 flex-1 rounded-[8px] px-2"
          aria-pressed={mobilePane === "edit"}
          onClick={() => selectPane("edit")}
        >
          <PencilLine className="size-4" />
          Edit
        </Button>
        <Button
          type="button"
          variant={mobilePane === "preview" ? "primary" : "outline"}
          shape="soft"
          className="min-w-0 flex-1 rounded-[8px] px-2"
          aria-pressed={mobilePane === "preview"}
          onClick={() => selectPane("preview")}
        >
          <Eye className="size-4" />
          Preview
        </Button>
        <Button
          type="button"
          variant="outline"
          shape="soft"
          className="rounded-[8px]"
          onClick={() => setAiOpen(true)}
          aria-label="AI assistant"
        >
          <Sparkles className="size-4" />
        </Button>
        <Button
          type="button"
          shape="soft"
          className="rounded-[8px]"
          disabled={exportStatus === "generating" || exportStatus === "preparing"}
          onClick={() => void downloadCoverLetterPdf(document.id, document)}
          aria-label="Download"
        >
          <Download className="size-4" />
        </Button>
      </MobileBottomBar>
    </div>
  );
}

function PanelShell({
  children,
  className,
  id,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={cn(
        "flex min-h-0 min-w-0 flex-col overflow-hidden bg-surface",
        "border-b border-line lg:border-b-0",
        "lg:rounded-[14px] lg:border lg:border-line lg:shadow-s",
        className,
      )}
    >
      {children}
    </section>
  );
}
