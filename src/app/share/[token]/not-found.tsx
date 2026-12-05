import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { CreateCvLink } from "@/features/landing/components/create-cv-link";

export default function SharedCvNotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-5xl items-center px-4 sm:px-6">
          <Logo href="/" compact />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <h1 className="font-serif text-2xl font-semibold text-ink">
          Share link unavailable
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          This link may have been turned off or never existed. Create your own
          CV in a few steps — free to start.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Button asChild shape="soft">
            <CreateCvLink>Create My CV</CreateCvLink>
          </Button>
          <Button asChild variant="outline" shape="soft">
            <Link href="/">Back home</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
