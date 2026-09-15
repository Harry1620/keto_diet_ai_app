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
  PersonStanding,
  Salad,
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
  DropdownMenuItem,
  DropdownMenuLabel,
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
  sport: PersonStanding,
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
    "grid w-full items-center gap-2.5 rounded-[13px] border border-line bg-paper px-3 py-2 text-left";
  const contextSummary = (
    <>
      <span className="size-[9px] rounded-full bg-context shadow-[0_0_0_4px_color-mix(in_srgb,var(--context)_15%,transparent)]" />
      <span className="min-w-0">
        <strong className="block truncate text-detail">{contextLabel}</strong>
        <small className="mt-px block truncate text-caption text-ink-soft">{contextDetail}</small>
      </span>
    </>
  );

  return (
    <div data-context={accent} className="min-h-screen md:grid md:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen border-r border-line bg-surface p-5 print:hidden md:flex md:flex-col">
        <div className="mb-8">
          {switcher?.length ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                className={cn(contextClassName, "cursor-pointer grid-cols-[12px_1fr_18px]")}
              >
                {contextSummary}
                <ChevronDown aria-hidden="true" className="w-4 text-ink-soft" />
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Switch dashboard</DropdownMenuLabel>
                  {switcher.map(({ href, label }) => {
                    const current = pathname === href || pathname.startsWith(`${href}/`);
                    return (
                      <DropdownMenuItem
                        aria-current={current ? "page" : undefined}
                        key={href}
                        render={<Link href={href} />}
                      >
                        {label}
                        {current && <Check aria-hidden="true" />}
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className={cn(contextClassName, "grid-cols-[12px_1fr]")}>{contextSummary}</div>
          )}
        </div>

        <nav className="grid gap-1" aria-label={`${contextLabel} navigation`}>
          {destinations.map(({ href, label, Icon, active }) => (
            <Link
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-[10px] px-3 py-2 text-sm font-strong",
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
        </nav>

        <div className="mt-auto border-t border-line pt-5">
          <p className="mb-4 flex items-center gap-2 text-caption text-ink-soft">
            <span className="size-2 rounded-full bg-leaf" />
            <strong className="text-ink">{demo ? "Demo mode" : "Sample data"}</strong>
          </p>
          <div className="flex items-center justify-between gap-3">
            {demo ? (
              <div className="flex items-center gap-2.5">
                <Avatar tone="demo" aria-label="Demo user" role="img">
                  <AvatarFallback>NA</AvatarFallback>
                </Avatar>
                {clerkConfigured && (
                  <Link
                    className="text-detail font-strong text-ink-soft hover:text-ink"
                    href="/sign-in"
                  >
                    Sign in
                  </Link>
                )}
              </div>
            ) : (
              <UserButton />
            )}
            <ThemeToggle />
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 border-b border-line bg-paper px-[18px] print:hidden md:hidden">
          <div className="flex h-[68px] items-center gap-3">
            <div className="min-w-0 flex-1">
              {switcher?.length ? (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    className={cn(
                      contextClassName,
                      "max-w-[220px] cursor-pointer grid-cols-[12px_1fr_18px]",
                    )}
                  >
                    {contextSummary}
                    <ChevronDown aria-hidden="true" className="w-4 text-ink-soft" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>Switch dashboard</DropdownMenuLabel>
                      {switcher.map(({ href, label }) => {
                        const current = pathname === href || pathname.startsWith(`${href}/`);
                        return (
                          <DropdownMenuItem
                            aria-current={current ? "page" : undefined}
                            key={href}
                            render={<Link href={href} />}
                          >
                            {label}
                            {current && <Check aria-hidden="true" />}
                          </DropdownMenuItem>
                        );
                      })}
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <div className={cn(contextClassName, "max-w-[220px] grid-cols-[12px_1fr]")}>
                  {contextSummary}
                </div>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <p className="flex items-center gap-2 text-caption text-ink-soft">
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
                      className="hidden text-detail font-strong text-ink-soft hover:text-ink sm:block"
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

        <main className="mx-auto w-full max-w-[1440px] px-[18px] pb-[124px] pt-8 md:px-[clamp(28px,4vw,58px)] md:pb-20 md:pt-[42px]">
          {children}
        </main>
      </div>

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
