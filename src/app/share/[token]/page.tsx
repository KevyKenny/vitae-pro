import { notFound } from "next/navigation";
import { SharedCvView } from "@/features/share/components/shared-cv-view";
import { getCurrentUser } from "@/lib/auth/session";
import { getSharedCvByToken } from "@/lib/cvs/share";
import { APP_NAME } from "@/lib/constants/navigation";

type PageProps = {
  params: Promise<{ token: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { token } = await params;
  try {
    const shared = await getSharedCvByToken(token);
    if (!shared) {
      return { title: `Shared CV · ${APP_NAME}` };
    }
    const name =
      shared.document.personal.fullName?.trim() ||
      shared.document.title?.trim() ||
      "CV";
    return {
      title: `${name} · Shared on ${APP_NAME}`,
      description: `View a professional CV shared with ${APP_NAME}. Create your own in a few steps.`,
      robots: { index: false, follow: false },
    };
  } catch {
    return { title: `Shared CV · ${APP_NAME}` };
  }
}

export default async function SharedCvPage({ params }: PageProps) {
  const { token } = await params;
  const shared = await getSharedCvByToken(token);
  if (!shared) notFound();

  const user = await getCurrentUser();
  const isOwner = Boolean(user && user.id === shared.ownerUserId);

  return (
    <SharedCvView
      document={shared.document}
      customization={shared.customization}
      isOwner={isOwner}
      editHref={`/cvs/${shared.cvId}/edit`}
    />
  );
}
