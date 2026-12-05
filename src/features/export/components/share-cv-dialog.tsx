"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Link2, Loader2, RefreshCw, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

type ShareState = {
  cvId: string;
  token: string;
  enabled: boolean;
  sharePath: string;
};

export function ShareCvDialog({
  open,
  onOpenChange,
  cvId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cvId: string;
}) {
  const [share, setShare] = useState<ShareState | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const absoluteUrl = share
    ? `${typeof window !== "undefined" ? window.location.origin : ""}${share.sharePath}`
    : "";

  const loadShare = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/cv/share?cvId=${encodeURIComponent(cvId)}`);
      const payload = (await response.json()) as {
        share?: ShareState | null;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error ?? "Could not load share settings.");
      }
      setShare(payload.share ?? null);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not load share settings.",
      );
    } finally {
      setLoading(false);
    }
  }, [cvId]);

  useEffect(() => {
    if (!open) return;
    void loadShare();
  }, [open, loadShare]);

  async function runAction(action: "enable" | "disable" | "rotate") {
    setBusy(true);
    try {
      const response = await fetch("/api/cv/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvId, action }),
      });
      const payload = (await response.json()) as {
        share?: ShareState | null;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error ?? "Could not update sharing.");
      }
      setShare(payload.share ?? null);
      if (action === "enable") toast.success("Share link ready");
      if (action === "disable") toast.success("Sharing turned off");
      if (action === "rotate") toast.success("New share link created");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update sharing.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    if (!absoluteUrl) return;
    try {
      await navigator.clipboard.writeText(absoluteUrl);
      setCopied(true);
      toast.success("Link copied");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy the link.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-1.5rem)] max-w-md rounded-[16px] p-5 sm:p-6">
        <DialogHeader>
          <DialogTitle>Share your CV</DialogTitle>
          <DialogDescription className="text-[0.95rem] leading-relaxed">
            Anyone with the link can view a read-only version. Only you can edit
            it while signed in.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-ink-soft">
            <Loader2 className="size-4 animate-spin" />
            Loading…
          </div>
        ) : share?.enabled ? (
          <div className="space-y-3">
            <label className="text-xs font-semibold tracking-wide text-ink-faint uppercase">
              Public link
            </label>
            <div className="flex gap-2">
              <Input
                readOnly
                value={absoluteUrl}
                className="h-11 font-mono text-[0.8rem]"
                onFocus={(event) => event.currentTarget.select()}
              />
              <Button
                type="button"
                shape="soft"
                className="h-11 shrink-0"
                onClick={() => void copyLink()}
              >
                {copied ? (
                  <Check className="size-4" />
                ) : (
                  <Copy className="size-4" />
                )}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
            <p className="text-[0.75rem] leading-relaxed text-ink-faint">
              Viewers see your finished CV and a prompt to create their own —
              they cannot change yours.
            </p>
          </div>
        ) : (
          <div className="rounded-[12px] border border-line bg-paper-dim/50 p-4 text-sm text-ink-soft">
            Sharing is off. Create a link when you&apos;re ready for others to
            view this CV.
          </div>
        )}

        <DialogFooter className="gap-2 sm:flex-col">
          {share?.enabled ? (
            <>
              <Button
                type="button"
                shape="soft"
                className="h-11 w-full"
                disabled={busy}
                onClick={() => void copyLink()}
              >
                <Link2 className="size-4" />
                Copy link
              </Button>
              <div className="flex w-full gap-2">
                <Button
                  type="button"
                  variant="outline"
                  shape="soft"
                  className="h-11 flex-1"
                  disabled={busy}
                  onClick={() => void runAction("rotate")}
                >
                  <RefreshCw className="size-4" />
                  New link
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  shape="soft"
                  className="h-11 flex-1 text-destructive"
                  disabled={busy}
                  onClick={() => void runAction("disable")}
                >
                  <ShieldOff className="size-4" />
                  Turn off
                </Button>
              </div>
            </>
          ) : (
            <Button
              type="button"
              shape="soft"
              className="h-12 w-full"
              disabled={busy || loading}
              onClick={() => void runAction("enable")}
            >
              {busy ? "Creating link…" : "Create share link"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
