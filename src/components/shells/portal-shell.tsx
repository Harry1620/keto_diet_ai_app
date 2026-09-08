"use client";

import { UserButton } from "@clerk/nextjs";
import {
  Activity,
  BookOpen,
  Brain,
  ChartNoAxesCombined,
  ChevronDown,
  ClipboardCheck,
  FileHeart,
  FileText,
  Gauge,
  HeartPulse,
  House,
  MessageSquareText,
  NotebookPen,
  Salad,
  Search,
  Settings,
  Trophy,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/providers/theme-toggle";
import { BrandMark } from "@/components/site/brand-mark";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const portalIcons = {
  activity: Activity,
  book: BookOpen,
  brain: Brain,
  chart: ChartNoAxesCombined,
  checkIn: ClipboardCheck,
  bloodReport: FileHeart,
  file: FileText,
  gauge: Gauge,
  help: HeartPulse,
  home: House,
  message: MessageSquareText,
  plan: NotebookPen,
  meal: Salad,
  settings: Settings,
  sport: Trophy,
  users: Users,
} as const;

export type PortalIcon = keyof typeof portalIcons;
export type PortalNavItem = { href: string; label: string; icon: PortalIcon };

export function PortalShell({
  children,
  contextLabel,
  contextDetail,
  nav,
  accent,
}: {
  children: React.ReactNode;
  contextLabel: string;
  contextDetail: string;
  nav: PortalNavItem[];
  accent: "personal" | "professional" | "client";
}) {
  const pathname = usePathname();
  const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

  // The portal root is a prefix of every sibling route, so the longest match wins
  // and only one nav item reads as active.
  const activeHref = nav
    .filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <div data-context={accent} className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-[color-mix(in_srgb,var(--line)_75%,transparent)] bg-[color-mix(in_srgb,var(--paper)_92%,transparent)] backdrop-blur-[15px]">
        <div className="mx-auto flex h-[68px] w-[min(1440px,100%)] items-center gap-4 px-[18px] md:h-[76px] md:px-[clamp(22px,4vw,58px)]">
          <BrandMark />

          <button
            className="hidden cursor-pointer grid-cols-[12px_1fr_18px] items-center gap-2.5 rounded-[13px] border border-line bg-paper px-3 py-2 text-left md:grid md:w-[220px]"
            type="button"
          >
            <span className="size-[9px] rounded-full bg-context shadow-[0_0_0_4px_color-mix(in_srgb,var(--context)_15%,transparent)]" />
            <span className="min-w-0">
              <strong className="block truncate text-[13px]">{contextLabel}</strong>
              <small className="mt-px block truncate text-[11px] text-ink-soft">
                {contextDetail}
              </small>
            </span>
            <ChevronDown aria-hidden="true" className="w-4 text-ink-soft" />
          </button>

          <label className="flex min-w-0 flex-1 items-center gap-2.5">
            <Search aria-hidden="true" className="w-[18px] shrink-0 text-ink-soft" />
            <span className="sr-only">Search</span>
            <Input
              type="search"
              placeholder="Search clients, plans, or sources"
              className="min-h-0 rounded-none border-0 bg-transparent p-0 text-[13px] md:text-base"
            />
          </label>

          <div className="flex shrink-0 items-center gap-2.5">
            <ThemeToggle />
            {clerkConfigured ? (
              <UserButton />
            ) : (
              <Avatar tone="demo" aria-label="Demo user" role="img">
                <AvatarFallback>NA</AvatarFallback>
              </Avatar>
            )}
          </div>
        </div>

        {/* Primary navigation. The rail scrolls horizontally instead of collapsing
            into a drawer, so every destination stays one tap away on small screens. */}
        <nav
          className="mx-auto w-[min(1440px,100%)] px-[18px] md:px-[clamp(22px,4vw,58px)]"
          aria-label={`${contextLabel} navigation`}
        >
          <div className="flex items-center gap-1 overflow-x-auto pb-2 md:gap-2">
            {nav.map(({ href, label, icon }) => {
              const Icon = portalIcons[icon];
              const active = href === activeHref;
              return (
                <Link
                  className={cn(
                    "flex min-h-11 shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm font-[650]",
                    active
                      ? "bg-context-soft text-context-strong"
                      : "text-ink-soft hover:bg-surface-strong hover:text-ink",
                  )}
                  href={href}
                  key={href}
                >
                  <Icon aria-hidden="true" className="size-[18px]" />
                  <span>{label}</span>
                </Link>
              );
            })}
            <p className="ml-auto flex shrink-0 items-center gap-2 pl-4 text-[11px] text-ink-soft">
              <span className="size-2 rounded-full bg-leaf" />
              <strong className="text-ink">{clerkConfigured ? "Connected" : "Demo mode"}</strong>
              {clerkConfigured ? "Identity service ready" : "Integration keys not required"}
            </p>
          </div>
        </nav>
      </header>

      <main className="mx-auto w-[min(1440px,100%)] px-[18px] pb-[70px] pt-8 md:px-[clamp(22px,4vw,58px)] md:pb-20 md:pt-[42px]">
        {children}
      </main>
    </div>
  );
}
