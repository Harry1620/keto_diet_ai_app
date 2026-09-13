"use client";

import { UserButton } from "@clerk/nextjs";
import {
  Activity,
  BookOpen,
  Brain,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  ClipboardCheck,
  FileText,
  Gauge,
  HeartPulse,
  House,
  NotebookPen,
  Salad,
  Trophy,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/providers/theme-toggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuLinkItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const portalIcons = {
  activity: Activity,
  book: BookOpen,
  brain: Brain,
  chart: ChartNoAxesCombined,
  checkIn: ClipboardCheck,
  file: FileText,
  gauge: Gauge,
  help: HeartPulse,
  home: House,
  plan: NotebookPen,
  meal: Salad,
  sport: Trophy,
  users: Users,
} as const;

export type PortalIcon = keyof typeof portalIcons;
export type PortalNavItem = { href: string; label: string; icon: PortalIcon };
export type PortalSwitcherItem = { href: string; label: string; detail: string };

export function PortalShell({
  children,
  contextLabel,
  contextDetail,
  nav,
  accent,
  demo = false,
  switcher,
}: {
  children: React.ReactNode;
  contextLabel: string;
  contextDetail: string;
  nav: PortalNavItem[];
  accent: "personal" | "professional" | "client";
  demo?: boolean;
  switcher?: PortalSwitcherItem[];
}) {
  const pathname = usePathname();
  const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

  // The portal root is a prefix of every sibling route, so the longest match wins
  // and only one nav item reads as active.
  const activeHref = nav
    .filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  const destinations = nav.map((item) => ({
    ...item,
    Icon: portalIcons[item.icon],
    active: item.href === activeHref,
  }));

  const contextClassName =
    "grid w-full max-w-[240px] items-center gap-2.5 rounded-[13px] border border-line bg-paper px-3 py-2 text-left md:hidden lg:grid lg:w-[170px] xl:w-[210px]";
  const contextSummary = (
    <>
      <span className="size-[9px] rounded-full bg-context shadow-[0_0_0_4px_color-mix(in_srgb,var(--context)_15%,transparent)]" />
      <span className="min-w-0">
        <strong className="block truncate text-[13px]">{contextLabel}</strong>
        <small className="mt-px block truncate text-[11px] text-ink-soft">{contextDetail}</small>
      </span>
    </>
  );

  return (
    <div data-context={accent} className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-[color-mix(in_srgb,var(--line)_75%,transparent)] bg-[color-mix(in_srgb,var(--paper)_92%,transparent)] backdrop-blur-[15px] print:hidden">
        <div className="mx-auto flex h-[68px] w-[min(1440px,100%)] items-center gap-4 px-[18px] md:h-[76px] md:px-[clamp(22px,4vw,58px)]">
          {/* Visible on phones, where the bottom bar owns navigation, and again from
              1050px up. Between those the header rail needs the room. Portals without
              anything to switch to show the context as a plain label. */}
          {switcher?.length ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                className={cn(
                  contextClassName,
                  "cursor-pointer grid-cols-[12px_1fr_18px] data-popup-open:bg-surface-strong",
                )}
              >
                {contextSummary}
                <ChevronDown aria-hidden="true" className="w-4 text-ink-soft" />
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-[260px]">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Switch dashboard</DropdownMenuLabel>
                  {switcher.map(({ href, label, detail }) => {
                    const current = pathname === href || pathname.startsWith(`${href}/`);
                    return (
                      <DropdownMenuLinkItem
                        aria-current={current ? "page" : undefined}
                        key={href}
                        render={<Link href={href} />}
                      >
                        <span className="min-w-0 flex-1">
                          <strong className="block truncate text-[13px]">{label}</strong>
                          <small className="block truncate text-[11px] text-ink-soft">
                            {detail}
                          </small>
                        </span>
                        {current && <Check aria-hidden="true" className="text-context-strong" />}
                      </DropdownMenuLinkItem>
                    );
                  })}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className={cn(contextClassName, "grid-cols-[12px_1fr]")}>{contextSummary}</div>
          )}

          {/* Tablet and desktop navigation. The rail scrolls horizontally when the
              destinations exceed the row, with a fade on the trailing edge. */}
          <nav
            className="relative hidden min-w-0 flex-1 after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:w-8 after:bg-gradient-to-l after:from-paper after:to-transparent after:content-[''] md:block"
            aria-label={`${contextLabel} navigation`}
          >
            <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] md:gap-2 [&::-webkit-scrollbar]:hidden">
              {destinations.map(({ href, label, Icon, active }) => (
                <Link
                  aria-current={active ? "page" : undefined}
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
              ))}
            </div>
          </nav>

          <span className="flex-1 md:hidden" />

          <div className="flex shrink-0 items-center gap-2.5">
            {/* Demo state is never dropped: the signal dot always renders and the label
                stays in the accessibility tree at every width. Below 800px the label is
                visually collapsed so the nav rail keeps its room. */}
            <p className="flex items-center gap-2 text-[11px] text-ink-soft">
              <span className="size-2 rounded-full bg-leaf" />
              <strong className="sr-only text-ink md:not-sr-only">
                {demo ? "Demo mode" : "Sample data"}
              </strong>
              <span className="sr-only">
                {demo
                  ? "Browsing sample data. No account required."
                  : "Signed in. Wellness dashboard content is illustrative."}
              </span>
            </p>
            <ThemeToggle />
            {demo ? (
              <>
                <Avatar tone="demo" aria-label="Demo user" role="img">
                  <AvatarFallback>NA</AvatarFallback>
                </Avatar>
                {clerkConfigured && (
                  <Link
                    className="hidden text-[13px] font-[650] text-ink-soft hover:text-ink sm:block"
                    href="/sign-in"
                  >
                    Sign in
                  </Link>
                )}
              </>
            ) : (
              <UserButton />
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-[min(1440px,100%)] px-[18px] pb-[124px] pt-8 md:px-[clamp(22px,4vw,58px)] md:pb-20 md:pt-[42px]">
        {children}
      </main>

      {/* Phone navigation. A floating bar keeps every destination in thumb reach,
          which a horizontally scrolling header rail cannot do at this width.
          Labels are dropped for space and preserved for assistive tech. */}
      <nav
        className="fixed inset-x-0 bottom-[calc(16px+env(safe-area-inset-bottom))] z-30 flex justify-center px-[18px] md:hidden print:hidden"
        aria-label={`${contextLabel} navigation`}
      >
        <div className="flex max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1.5 shadow-object [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {destinations.map(({ href, label, Icon, active }) => (
            <Link
              aria-current={active ? "page" : undefined}
              className={cn(
                "grid size-11 shrink-0 place-items-center rounded-full",
                active ? "bg-context-soft text-context-strong" : "text-ink-soft",
              )}
              href={href}
              key={href}
            >
              <Icon aria-hidden="true" className="size-[19px]" />
              <span className="sr-only">{label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
