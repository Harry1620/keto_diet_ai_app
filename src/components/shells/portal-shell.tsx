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
  Settings,
  Trophy,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/providers/theme-toggle";
import { BrandMark } from "@/components/site/brand-mark";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
          <BrandMark compact />

          <button
            className="hidden cursor-pointer grid-cols-[12px_1fr_16px] items-center gap-2 rounded-[13px] border border-line bg-paper px-2.5 py-2 text-left lg:grid lg:w-[178px]"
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

          {/* Primary navigation. The rail scrolls horizontally instead of collapsing
              into a drawer, so every destination stays one tap away on small screens. */}
          <nav
            className="relative min-w-0 flex-1 after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:w-8 after:bg-gradient-to-l after:from-paper after:to-transparent after:content-['']"
            aria-label={`${contextLabel} navigation`}
          >
            <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] md:gap-2 [&::-webkit-scrollbar]:hidden">
              {nav.map(({ href, label, icon }) => {
                const Icon = portalIcons[icon];
                const active = href === activeHref;
                return (
                  <Link
                    className={cn(
                      "flex min-h-11 shrink-0 items-center gap-1.5 rounded-md px-2.5 py-2 text-sm font-[650]",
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
            </div>
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            {/* Demo state is never dropped: the signal dot always renders and the label
                stays in the accessibility tree at every width. Below 800px the label is
                visually collapsed so the nav rail keeps its room. */}
            <p className="flex items-center gap-2 text-[11px] text-ink-soft">
              <span className="size-2 rounded-full bg-leaf" />
              <strong className="sr-only text-ink md:not-sr-only">
                {clerkConfigured ? "Connected" : "Demo mode"}
              </strong>
              <span className="sr-only">
                {clerkConfigured ? "Identity service ready" : "Integration keys not required"}
              </span>
            </p>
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
      </header>

      <main className="mx-auto w-[min(1440px,100%)] px-[18px] pb-[70px] pt-8 md:px-[clamp(22px,4vw,58px)] md:pb-20 md:pt-[42px]">
        {children}
      </main>
    </div>
  );
}
