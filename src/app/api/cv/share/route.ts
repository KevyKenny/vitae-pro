import { NextResponse } from "next/server";
import { z } from "zod";
import {
  disableCvShare,
  enableCvShare,
  getCvShareState,
  rotateCvShareToken,
} from "@/lib/cvs/share";

const bodySchema = z.object({
  cvId: z.string().uuid(),
  action: z.enum(["enable", "disable", "rotate"]).default("enable"),
});

function shareError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const cvId = searchParams.get("cvId");
    if (!cvId || !z.string().uuid().safeParse(cvId).success) {
      return shareError("Invalid CV id.", 400);
    }

    const state = await getCvShareState(cvId);
    return NextResponse.json({ share: state });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not load share settings.";
    const status = message.toLowerCase().includes("sign in")
      ? 401
      : message.toLowerCase().includes("permission")
        ? 403
        : 500;
    return shareError(message, status);
  }
}

export async function POST(request: Request) {
  try {
    const body = bodySchema.parse(await request.json());

    if (body.action === "disable") {
      await disableCvShare(body.cvId);
      return NextResponse.json({ share: null });
    }

    if (body.action === "rotate") {
      const share = await rotateCvShareToken(body.cvId);
      return NextResponse.json({ share });
    }

    const share = await enableCvShare(body.cvId);
    return NextResponse.json({ share });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return shareError(error.issues[0]?.message ?? "Invalid request.", 400);
    }
    const message =
      error instanceof Error ? error.message : "Could not update share settings.";
    const status = message.toLowerCase().includes("sign in")
      ? 401
      : message.toLowerCase().includes("permission")
        ? 403
        : 500;
    return shareError(message, status);
  }
}
