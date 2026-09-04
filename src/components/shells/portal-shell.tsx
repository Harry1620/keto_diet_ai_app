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
  Menu,
  MessageSquareText,
  NotebookPen,
  Salad,
  Search,
  Settings,
  Trophy,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ThemeToggle } from "@/components/providers/theme-toggle";
import { BrandMark } from "@/components/site/brand-mark";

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
  const [open, setOpen] = useState(false);
  const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

  return (
    <div className={`portal portal-${accent}`}>
      <aside className={`portal-sidebar ${open ? "is-open" : ""}`}>
        <div className="sidebar-topline">
          <BrandMark />
          <button
            className="icon-button mobile-close"
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close navigation"
          >
            <X />
          </button>
        </div>

        <button className="context-switcher" type="button">
          <span className="context-dot" />
          <span>
            <strong>{contextLabel}</strong>
            <small>{contextDetail}</small>
          </span>
          <ChevronDown aria-hidden="true" />
        </button>

        <nav className="portal-nav" aria-label={`${contextLabel} navigation`}>
          {nav.map(({ href, label, icon }) => {
            const Icon = portalIcons[icon];
            const active =
              pathname === href || (href !== "/personal" && pathname.startsWith(`${href}/`));
            return (
              <Link
                className={active ? "is-active" : ""}
                href={href}
                key={href}
                onClick={() => setOpen(false)}
              >
                <Icon aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-note">
          <span className="signal-light" />
          <p>
            <strong>{clerkConfigured ? "Connected" : "Demo mode"}</strong>
            <br />
            {clerkConfigured ? "Identity service ready" : "Integration keys not required"}
          </p>
        </div>
      </aside>

      {open ? (
        <button
          className="sidebar-scrim"
          type="button"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <div className="portal-stage">
        <header className="portal-header">
          <button
            className="icon-button menu-button"
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open navigation"
          >
            <Menu />
          </button>
          <label className="global-search">
            <Search aria-hidden="true" />
            <span className="sr-only">Search</span>
            <input type="search" placeholder="Search clients, plans, or sources" />
          </label>
          <div className="header-actions">
            <ThemeToggle />
            {clerkConfigured ? (
              <UserButton />
            ) : (
              <span className="demo-avatar" aria-label="Demo user" role="img">
                NA
              </span>
            )}
          </div>
        </header>
        <main className="portal-content">{children}</main>
      </div>
    </div>
  );
}
