import { redirect } from "next/navigation";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * Legacy URL kept for bookmarks. Prefer `/create-cv`.
 * `next.config.ts` also redirects `/cvs/new` → `/create-cv`.
 */
export default async function LegacyNewCvPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") query.set(key, value);
    else if (Array.isArray(value)) {
      for (const item of value) query.append(key, item);
    }
  }
  const suffix = query.toString();
  redirect(suffix ? `/create-cv?${suffix}` : "/create-cv");
}
