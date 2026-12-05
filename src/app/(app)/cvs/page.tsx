"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  Copy,
  Download,
  FilePlus2,
  FileText,
  MoreHorizontal,
  Pencil,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/layout/app-header";
import { PageContainer } from "@/components/layout/page-container";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionCard } from "@/components/shared/section-card";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCreateCv } from "@/features/cv-editor/hooks/use-create-cv";
import { usePaidCvDownload } from "@/features/export/hooks/use-paid-cv-download";
import {
  archiveCv,
  cvErrorMessage,
  deleteCv,
  duplicateCv,
  listUserCvs,
  setDefaultCv,
  unarchiveCv,
  type CvListItem,
} from "@/lib/cvs";
import { formatRelativeTime } from "@/lib/utils";

type ListTab = "active" | "archived";

export default function CvsPage() {
  const router = useRouter();
  const { creating, createAndOpen } = useCreateCv();
  const { requestDownload, paymentDialog } = usePaidCvDownload();
  const [items, setItems] = useState<CvListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<ListTab>("active");
  const [deleteTarget, setDeleteTarget] = useState<CvListItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const cvs = await listUserCvs({ includeArchived: true });
      setItems(cvs);
    } catch (error) {
      toast.error(cvErrorMessage(error, "Could not load your CVs."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const activeItems = useMemo(
    () => items.filter((cv) => cv.status !== "archived"),
    [items],
  );
  const archivedItems = useMemo(
    () => items.filter((cv) => cv.status === "archived"),
    [items],
  );
  const visibleItems = tab === "archived" ? archivedItems : activeItems;

  async function handleDuplicate(cv: CvListItem) {
    setBusyId(cv.id);
    try {
      const { id } = await duplicateCv(cv.id);
      toast.success("CV duplicated");
      router.push(`/cvs/${id}/edit`);
    } catch (error) {
      toast.error(cvErrorMessage(error, "Could not duplicate CV."));
    } finally {
      setBusyId(null);
    }
  }

  async function handleDefault(cv: CvListItem) {
    setBusyId(cv.id);
    try {
      await setDefaultCv(cv.id);
      toast.success("Default CV updated");
      await refresh();
    } catch (error) {
      toast.error(cvErrorMessage(error, "Could not set default CV."));
    } finally {
      setBusyId(null);
    }
  }

  async function handleArchive(cv: CvListItem) {
    setBusyId(cv.id);
    try {
      await archiveCv(cv.id);
      toast.success("CV archived");
      await refresh();
      setTab("archived");
    } catch (error) {
      toast.error(cvErrorMessage(error, "Could not archive CV."));
    } finally {
      setBusyId(null);
    }
  }

  async function handleUnarchive(cv: CvListItem) {
    setBusyId(cv.id);
    try {
      await unarchiveCv(cv.id);
      toast.success("CV restored");
      await refresh();
      setTab("active");
    } catch (error) {
      toast.error(cvErrorMessage(error, "Could not restore CV."));
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const cv = deleteTarget;
    setDeleteTarget(null);
    setBusyId(cv.id);
    try {
      await deleteCv(cv.id);
      toast.success("CV deleted");
      await refresh();
    } catch (error) {
      toast.error(cvErrorMessage(error, "Could not delete CV."));
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <PageContainer>
        <AppHeader title="My CVs" description="Create and manage your documents." />
        <LoadingSkeleton variant="list" />
      </PageContainer>
    );
  }

  if (items.length === 0) {
    return (
      <PageContainer>
        <AppHeader title="My CVs" description="Create and manage your documents." />
        <EmptyState
          icon={FileText}
          title="No CV created"
          description="Start with a blank document prefilled from your profile."
          actionLabel={creating ? "Creating…" : "Create New CV"}
          onAction={() => void createAndOpen()}
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <AppHeader
        title="My CVs"
        description="Open a document to continue editing."
        actions={
          <Button
            type="button"
            variant="outline"
            shape="soft"
            disabled={creating}
            onClick={() => void createAndOpen()}
          >
            <FilePlus2 className="size-4" />
            {creating ? "Creating…" : "New CV"}
          </Button>
        }
        showNewCv={false}
      />

      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as ListTab)}
        className="gap-4"
      >
        <TabsList className="h-11 w-full justify-start gap-1 bg-paper-dim p-1 sm:w-auto">
          <TabsTrigger value="active" className="flex-1 sm:flex-none">
            Active
            <span className="ml-1.5 rounded-full bg-ink/5 px-1.5 py-0.5 text-[0.7rem] tabular-nums text-ink-soft">
              {activeItems.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="archived" className="flex-1 sm:flex-none">
            Archived
            <span className="ml-1.5 rounded-full bg-ink/5 px-1.5 py-0.5 text-[0.7rem] tabular-nums text-ink-soft">
              {archivedItems.length}
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value={tab} className="mt-0">
          <SectionCard
            title={tab === "archived" ? "Archived documents" : "All documents"}
          >
            {visibleItems.length === 0 ? (
              <EmptyState
                icon={tab === "archived" ? Archive : FileText}
                title={
                  tab === "archived"
                    ? "No archived CVs"
                    : "No active CVs"
                }
                description={
                  tab === "archived"
                    ? "Archived CVs will show up here. You can restore them anytime."
                    : archivedItems.length > 0
                      ? "All of your CVs are archived. Open the Archived tab to restore one."
                      : "Create a new CV to get started."
                }
                actionLabel={
                  tab === "active" && archivedItems.length > 0
                    ? "View archived"
                    : tab === "active"
                      ? creating
                        ? "Creating…"
                        : "Create New CV"
                      : undefined
                }
                onAction={
                  tab === "active" && archivedItems.length > 0
                    ? () => setTab("archived")
                    : tab === "active"
                      ? () => void createAndOpen()
                      : undefined
                }
                className="border-0 bg-transparent py-10"
              />
            ) : (
              <ul className="divide-y divide-line pb-2">
                {visibleItems.map((cv) => {
                  const isArchived = cv.status === "archived";
                  return (
                    <li
                      key={cv.id}
                      className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-ink">{cv.title}</p>
                          {cv.isDefault ? (
                            <Badge variant="gold">Default</Badge>
                          ) : null}
                          <Badge variant="outline">{cv.status}</Badge>
                          <Badge variant="outline">{cv.completion ?? 0}%</Badge>
                          {cv.score != null ? (
                            <Badge variant="default">{cv.score}/100</Badge>
                          ) : null}
                        </div>
                        <p className="mt-1 text-sm text-ink-faint">
                          {cv.templateName}
                          {cv.targetRole ? ` · ${cv.targetRole}` : ""} · Edited{" "}
                          {formatRelativeTime(cv.updatedAt)}
                        </p>
                      </div>
                      <div className="flex w-full items-center gap-2 sm:w-auto sm:shrink-0">
                        {isArchived ? (
                          <Button
                            type="button"
                            shape="soft"
                            className="h-10 flex-1 rounded-[8px] sm:h-9 sm:flex-none sm:px-4"
                            disabled={busyId === cv.id}
                            onClick={() => void handleUnarchive(cv)}
                          >
                            <ArchiveRestore className="size-4" />
                            Restore
                          </Button>
                        ) : (
                          <Button
                            asChild
                            shape="soft"
                            className="h-10 flex-1 rounded-[8px] sm:h-9 sm:flex-none sm:px-4"
                          >
                            <Link href={`/cvs/${cv.id}/edit`}>Continue</Link>
                          </Button>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              shape="soft"
                              className="h-10 w-10 shrink-0 rounded-[8px] sm:h-9 sm:w-9"
                              disabled={busyId === cv.id}
                              aria-label={`Actions for ${cv.title}`}
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link href={`/cvs/${cv.id}/edit`}>
                                <Pencil className="size-4" />
                                Open
                              </Link>
                            </DropdownMenuItem>
                            {isArchived ? (
                              <DropdownMenuItem
                                onClick={() => void handleUnarchive(cv)}
                              >
                                <ArchiveRestore className="size-4" />
                                Restore
                              </DropdownMenuItem>
                            ) : (
                              <>
                                <DropdownMenuItem
                                  onClick={() => void handleDuplicate(cv)}
                                >
                                  <Copy className="size-4" />
                                  Duplicate
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => requestDownload(cv.id)}
                                >
                                  <Download className="size-4" />
                                  Download PDF
                                </DropdownMenuItem>
                                {!cv.isDefault ? (
                                  <DropdownMenuItem
                                    onClick={() => void handleDefault(cv)}
                                  >
                                    <Star className="size-4" />
                                    Set as default
                                  </DropdownMenuItem>
                                ) : null}
                                <DropdownMenuItem
                                  onClick={() => void handleArchive(cv)}
                                >
                                  <Archive className="size-4" />
                                  Archive
                                </DropdownMenuItem>
                              </>
                            )}
                            {!isArchived ? null : (
                              <DropdownMenuItem
                                onClick={() => requestDownload(cv.id)}
                              >
                                <Download className="size-4" />
                                Download PDF
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={() => setDeleteTarget(cv)}
                            >
                              <Trash2 className="size-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </SectionCard>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete this CV?"
        description="This action cannot be undone. All sections and content for this CV will be permanently removed."
        confirmLabel="Delete"
        destructive
        onConfirm={() => void confirmDelete()}
      />

      {paymentDialog}
    </PageContainer>
  );
}
