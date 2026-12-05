"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CreateCvLink } from "@/features/landing/components/create-cv-link";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { APP_HOME_PATH } from "@/lib/constants/features";
import { cn, getInitials } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";

const SECTION_NAV = [
  { label: "Templates", href: "/#templates" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "AI tools", href: "/#ai-tools" },
  { label: "Pricing", href: "/pricing" },
  { label: "FAQ", href: "/#faq" },
];

function accountInitials(
  first?: string | null,
  last?: string | null,
  email?: string | null,
) {
  const name = [first, last].filter(Boolean).join(" ").trim();
  if (name) return getInitials(name);
  const letter = email?.trim().charAt(0);
  return letter ? letter.toUpperCase() : "?";
}

export function LandingNavbar() {
  const { user, profile, loading } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  const signedIn = Boolean(user);
  const initials = accountInitials(
    profile?.first_name,
    profile?.last_name,
    user?.email,
  );

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b transition-[background,box-shadow,border-color] duration-200",
        scrolled
          ? "border-line bg-paper/85 shadow-s backdrop-blur-md"
          : "border-transparent bg-transparent",
      )}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
        <Logo href="/" />

        <nav
          className="mx-auto hidden items-center gap-1 md:flex"
          aria-label="Primary"
        >
          {SECTION_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {loading ? (
            <span
              className="hidden size-9 animate-pulse rounded-full bg-paper-dim md:inline-flex"
              aria-hidden
            />
          ) : signedIn ? (
            <Button
              asChild
              variant="ghost"
              size="icon"
              shape="soft"
              className="hidden rounded-full p-0 md:inline-flex"
            >
              <Link href={APP_HOME_PATH} aria-label="Open My CVs">
                <Avatar className="size-9">
                  <AvatarFallback className="text-[0.72rem] font-semibold tracking-normal uppercase">
                    {initials}
                  </AvatarFallback>
                </Avatar>
              </Link>
            </Button>
          ) : (
            <Button asChild variant="ghost" className="hidden md:inline-flex">
              <Link href="/auth/sign-in">Login</Link>
            </Button>
          )}
          <Button asChild shape="soft" className="hidden md:inline-flex">
            <CreateCvLink>Create My CV</CreateCvLink>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            shape="soft"
            className="md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-line bg-paper/95 backdrop-blur-md md:hidden"
          >
            <nav className="flex flex-col gap-1 px-4 py-4 safe-pb" aria-label="Mobile">
              {SECTION_NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-[8px] px-3 py-3.5 text-sm font-semibold text-ink transition-colors hover:bg-paper-dim"
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
              <div className="mt-3 grid gap-2">
                {loading ? null : signedIn ? (
                  <Button asChild variant="outline" shape="soft" className="h-12">
                    <Link
                      href={APP_HOME_PATH}
                      onClick={() => setOpen(false)}
                      className="inline-flex items-center gap-2"
                    >
                      <Avatar className="size-7">
                        <AvatarFallback className="text-[0.65rem] font-semibold uppercase">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                      My CVs
                    </Link>
                  </Button>
                ) : (
                  <Button asChild variant="outline" shape="soft" className="h-12">
                    <Link href="/auth/sign-in" onClick={() => setOpen(false)}>
                      Login
                    </Link>
                  </Button>
                )}
                <Button asChild shape="soft" className="h-12">
                  <CreateCvLink onNavigate={() => setOpen(false)}>
                    Create My CV
                  </CreateCvLink>
                </Button>
              </div>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
