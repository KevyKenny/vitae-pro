import "server-only";

import type { CvDocument } from "@/features/cv-editor/types";
import type { TemplateCustomization } from "@/features/templates/types";
import { getCurrentUser } from "@/lib/auth/session";
import { assembleCvDocument } from "@/lib/cvs/mappers";
import { ensureDocumentSections } from "@/lib/cvs/defaults";
import { cvErrorMessage } from "@/lib/cvs/errors";
import { loadCvParts } from "@/lib/cvs/repository";
import type { Json } from "@/lib/database/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { parseTemplateCustomization } from "@/lib/templates/mappers";

export type CvShareState = {
  cvId: string;
  token: string;
  enabled: boolean;
  sharePath: string;
};

/** Stored in export_drafts.payload — reuses an existing table (no migration required). */
type ShareDraftPayload = {
  __share: true;
  cvId: string;
};

const SHARE_TTL_MS = 365 * 24 * 60 * 60 * 1000;

function sharePathForToken(token: string) {
  return `/share/${token}`;
}

function isSharePayload(value: unknown): value is ShareDraftPayload {
  return Boolean(
    value &&
      typeof value === "object" &&
      (value as ShareDraftPayload).__share === true &&
      typeof (value as ShareDraftPayload).cvId === "string",
  );
}

async function assertOwnedCv(cvId: string, userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cvs")
    .select("id")
    .eq("id", cvId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw new Error(cvErrorMessage(error));
  if (!data) {
    throw new Error("You don't have permission to share this CV.");
  }
}

async function listShareDraftsForCv(cvId: string, userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("export_drafts")
    .select("token, payload, expires_at")
    .eq("user_id", userId)
    .eq("document_type", "cv")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });

  if (error) throw new Error(cvErrorMessage(error));

  return (data ?? []).filter((row) => {
    if (!isSharePayload(row.payload)) return false;
    return row.payload.cvId === cvId;
  });
}

async function deleteShareDraftsForCv(cvId: string, userId: string) {
  const existing = await listShareDraftsForCv(cvId, userId);
  if (existing.length === 0) return;

  const supabase = await createClient();
  const tokens = existing.map((row) => row.token);
  const { error } = await supabase
    .from("export_drafts")
    .delete()
    .in("token", tokens);

  if (error) throw new Error(cvErrorMessage(error));
}

export async function getCvShareState(cvId: string): Promise<CvShareState | null> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Sign in to manage sharing.");
  await assertOwnedCv(cvId, user.id);

  const drafts = await listShareDraftsForCv(cvId, user.id);
  const latest = drafts[0];
  if (!latest) return null;

  return {
    cvId,
    token: latest.token,
    enabled: true,
    sharePath: sharePathForToken(latest.token),
  };
}

/** Create or refresh a share link for the owner's CV. */
export async function enableCvShare(cvId: string): Promise<CvShareState> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Sign in to share your CV.");
  await assertOwnedCv(cvId, user.id);

  const existing = await listShareDraftsForCv(cvId, user.id);
  if (existing[0]) {
    return {
      cvId,
      token: existing[0].token,
      enabled: true,
      sharePath: sharePathForToken(existing[0].token),
    };
  }

  const supabase = await createClient();
  const token = crypto.randomUUID();
  const payload: ShareDraftPayload = { __share: true, cvId };
  const { data, error } = await supabase
    .from("export_drafts")
    .insert({
      token,
      user_id: user.id,
      document_type: "cv",
      payload: payload as unknown as Json,
      expires_at: new Date(Date.now() + SHARE_TTL_MS).toISOString(),
    })
    .select("token")
    .single();

  if (error) throw new Error(cvErrorMessage(error));

  return {
    cvId,
    token: data.token,
    enabled: true,
    sharePath: sharePathForToken(data.token),
  };
}

export async function disableCvShare(cvId: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Sign in to manage sharing.");
  await assertOwnedCv(cvId, user.id);
  await deleteShareDraftsForCv(cvId, user.id);
}

export async function rotateCvShareToken(cvId: string): Promise<CvShareState> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Sign in to manage sharing.");
  await assertOwnedCv(cvId, user.id);

  await deleteShareDraftsForCv(cvId, user.id);

  const supabase = await createClient();
  const token = crypto.randomUUID();
  const payload: ShareDraftPayload = { __share: true, cvId };
  const { data, error } = await supabase
    .from("export_drafts")
    .insert({
      token,
      user_id: user.id,
      document_type: "cv",
      payload: payload as unknown as Json,
      expires_at: new Date(Date.now() + SHARE_TTL_MS).toISOString(),
    })
    .select("token")
    .single();

  if (error) throw new Error(cvErrorMessage(error));

  return {
    cvId,
    token: data.token,
    enabled: true,
    sharePath: sharePathForToken(data.token),
  };
}

export type SharedCvPayload = {
  document: CvDocument;
  customization: TemplateCustomization | null;
  ownerUserId: string;
  cvId: string;
};

/**
 * Resolve a public share token to CV content.
 * Uses the service-role client so RLS does not block anonymous viewers.
 */
export async function getSharedCvByToken(
  token: string,
): Promise<SharedCvPayload | null> {
  const trimmed = token.trim();
  if (!trimmed) return null;

  const admin = createAdminClient();
  const { data: draft, error: draftError } = await admin
    .from("export_drafts")
    .select("token, user_id, payload, expires_at")
    .eq("token", trimmed)
    .maybeSingle();

  if (draftError) {
    console.error("[getSharedCvByToken]", draftError.message);
    return null;
  }
  if (!draft || !isSharePayload(draft.payload)) return null;
  if (new Date(draft.expires_at).getTime() <= Date.now()) {
    await admin.from("export_drafts").delete().eq("token", trimmed);
    return null;
  }

  const cvId = draft.payload.cvId;
  const { data: cvRow, error: cvError } = await admin
    .from("cvs")
    .select("id, user_id, template_id, template_key")
    .eq("id", cvId)
    .maybeSingle();

  if (cvError || !cvRow) return null;
  // Token must still belong to the CV owner.
  if (cvRow.user_id !== draft.user_id) return null;

  const parts = await loadCvParts(admin, cvId);
  if (!parts) return null;

  const document = ensureDocumentSections(assembleCvDocument(parts));
  const customization = await loadSharedCustomization(
    admin,
    cvRow.user_id,
    cvRow.template_id,
    document.templateId,
  );

  return {
    document,
    customization,
    ownerUserId: cvRow.user_id,
    cvId: cvRow.id,
  };
}

async function loadSharedCustomization(
  admin: ReturnType<typeof createAdminClient>,
  ownerUserId: string,
  templateId: string | null,
  templateStyleKey: string,
): Promise<TemplateCustomization | null> {
  try {
    if (templateId) {
      const { data: templateRow } = await admin
        .from("templates")
        .select("slug")
        .eq("id", templateId)
        .maybeSingle();

      if (templateRow?.slug) {
        const { data } = await admin
          .from("user_template_customizations")
          .select("customization")
          .eq("user_id", ownerUserId)
          .eq("template_slug", templateRow.slug)
          .maybeSingle();
        if (data?.customization) {
          return parseTemplateCustomization(data.customization, templateRow.slug);
        }
      }
    }

    const { data } = await admin
      .from("user_template_customizations")
      .select("customization")
      .eq("user_id", ownerUserId)
      .eq("template_slug", templateStyleKey)
      .maybeSingle();

    if (!data?.customization) return null;
    return parseTemplateCustomization(data.customization, templateStyleKey);
  } catch {
    return null;
  }
}
