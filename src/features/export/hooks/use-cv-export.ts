"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import type { CvDocument } from "@/features/cv-editor/types";
import { buildCvFilename } from "@/lib/export/filename";
import { validateCvExport } from "@/lib/export/validation";

export type ExportStatus = "idle" | "preparing" | "generating" | "done" | "error";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function useCvExport() {
  const [status, setStatus] = useState<ExportStatus>("idle");

  const downloadCvPdf = useCallback(
    async (
      cvId: string,
      document?: CvDocument,
      pageSize: "a4" | "letter" = "a4",
    ): Promise<boolean> => {
      if (document) {
        const validation = validateCvExport(document);
        if (!validation.canExport) {
          toast.error(validation.blockers[0]);
          return false;
        }

        for (const warning of validation.warnings) {
          toast.warning(warning);
        }
      }

      setStatus("preparing");

      try {
        setStatus("generating");
        const response = await fetch("/api/export/cv", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cvId,
            ...(document ? { document } : {}),
            pageSize,
          }),
        });

        if (!response.ok) {
          const payload = (await response.json().catch(() => null)) as {
            message?: string;
            error?: string;
          } | null;
          throw new Error(
            payload?.message ??
              "Could not generate your CV PDF. Please try again.",
          );
        }

        const blob = await response.blob();
        if (!blob.size || blob.type.includes("json")) {
          throw new Error("Could not generate your CV PDF. Please try again.");
        }

        const disposition = response.headers.get("Content-Disposition");
        const filename =
          disposition?.match(/filename="(.+?)"/)?.[1] ??
          (document ? buildCvFilename(document) : "VitatePro_CV.pdf");
        downloadBlob(blob, filename);
        setStatus("done");
        toast.success("Download complete");
        return true;
      } catch (error) {
        setStatus("error");
        toast.error(
          error instanceof Error ? error.message : "Could not download your CV.",
        );
        return false;
      } finally {
        window.setTimeout(() => setStatus("idle"), 1200);
      }
    },
    [],
  );

  return { status, downloadCvPdf };
}
