import {
  ArrowDown,
  ArrowRight,
  BookOpenCheck,
  Check,
  ClipboardCheck,
  HeartHandshake,
  LockKeyhole,
  MessageCircle,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import Image from "next/image";
import Link from "next/link";
import { ThemeToggle } from "@/components/providers/theme-toggle";
import { AccountEntry } from "@/components/site/account-entry";
import { BrandMark } from "@/components/site/brand-mark";
import { FeatureTour } from "@/components/site/feature-tour";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/* Direction contract, code-led. Seed 99030e90; supplied image and palette override the roll.
THESIS: One place for personal wellness and professional care, with three equal entry points.
OWN-WORLD: Botanical image, Manrope, paper and leaf tokens, flat shadcn controls.
STORY: Understand the offer, choose a context, explore its tools, see how approval works.
FIRST VIEWPORT: Wide landscape behind centered headline and action; three preserved portals below.
FORM: User-pinned botanical landscape with an interactive product field guide.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.
*/
const shell = "mx-auto w-[min(1200px,calc(100%-28px))] sm:w-[min(1200px,calc(100%-40px))]";
const contexts = [
  {
    href: "/personal",
    icon: UserRound,
    title: "Personal",
    body: "Meals built from your blood report, plus mental wellness, sports readiness, and goals owned by you.",
    cta: "Open Personal",
  },
  {
    href: "/pro/demo",
    icon: ClipboardCheck,
    title: "Professional",
    body: "Clients, approved knowledge, notes, check-ins, drafts, and publication controls.",
    cta: "View workspace",
    note: "Illustrative sample workspace",
  },
  {
    href: "/client/demo",
    icon: HeartHandshake,
    title: "Client",
    body: "Published plans, progress, tasks, messages, and structured check-ins.",
    cta: "View client portal",
    note: "Illustrative sample portal",
  },
];
const tools = [
  {
    value: "personal",
    title: "Make room for your everyday wellbeing.",
    description:
      "Bring your meals, movement, and reflections into one private space. Keep your goals and history together as your routine changes.",
    points: [
      "Plan meals and keep a food history",
      "Reflect on mental wellness and sports readiness",
      "Keep goals and PDF blood reports in one place",
    ],
    href: "/personal",
    cta: "Explore Personal",
    preview: "Your day, in one place",
    note: "Illustrative personal overview",
    rows: [
      { title: "Meals", body: "Plan your next meal and record what you ate.", label: "Nutrition" },
      {
        title: "A moment to reflect",
        body: "Check in with your mood and energy.",
        label: "Mental wellness",
      },
      {
        title: "Movement & recovery",
        body: "Review your readiness before your next session.",
        label: "Sports",
      },
    ],
  },
  {
    value: "professional",
    title: "Keep the reasoning with the plan.",
    description:
      "Bring client context and approved knowledge into the same workspace. Review source-linked AI drafts, make your edits, and decide what gets published.",
    points: [
      "Organize clients, notes, and check-ins",
      "Build a library of approved sources",
      "Review drafts before publishing to clients",
    ],
    href: "/pro/demo",
    cta: "Explore the workspace",
    preview: "A plan with a paper trail",
    note: "Illustrative professional workflow",
    rows: [
      {
        title: "Approved knowledge",
        body: "Choose the sources that can inform a draft.",
        label: "Source",
      },
      {
        title: "Plan draft",
        body: "Review recommendations alongside their evidence.",
        label: "Review",
      },
      {
        title: "Professional approval",
        body: "Publish the version you want your client to see.",
        label: "Publish",
      },
    ],
  },
  {
    value: "client",
    title: "Know what to do next. Stay in touch.",
    description:
      "Find the plan your professional has shared with you. Follow your tasks, record progress, and keep the conversation going between check-ins.",
    points: [
      "Read your published plan and assigned tasks",
      "Share progress through structured check-ins",
      "Message your professional in your client portal",
    ],
    href: "/client/demo",
    cta: "Explore the client portal",
    preview: "Your care, between check-ins",
    note: "Illustrative client overview",
    rows: [
      {
        title: "Your published plan",
        body: "Read the guidance your professional approved.",
        label: "Plan",
      },
      {
        title: "Your next check-in",
        body: "Share how the plan is fitting into your week.",
        label: "Check-in",
      },
      {
        title: "A conversation that continues",
        body: "Keep questions and updates with your care team.",
        label: "Messages",
      },
    ],
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-paper">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:p-3"
      >
        Skip to content
      </a>
      <header className={`${shell} flex h-20 items-center justify-between gap-4`}>
        <BrandMark />
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-8 text-sm font-semibold text-ink-soft md:flex"
        >
          <Link href="#spaces" className="hover:text-leaf">
            Your spaces
          </Link>
          <Link href="#features" className="hover:text-leaf">
            Inside Nourish
          </Link>
          <Link href="#how-it-works" className="hover:text-leaf">
            How it works
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <AccountEntry
            signedIn={
              <Button variant="secondary" render={<Link href="/account" />}>
                Open your workspace
              </Button>
            }
            signedOut={
              <Button variant="secondary" render={<Link href="/sign-in" />}>
                Sign in
              </Button>
            }
          />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="outline-none">
        <section
          className="relative isolate mx-2 overflow-hidden rounded-xl sm:mx-5"
          aria-labelledby="hero-title"
        >
          <Image
            src="/images/nourish-hero.png"
            alt=""
            fill
            priority
            sizes="100vw"
            className="-z-20 object-cover object-center"
          />
          <div className="absolute inset-0 -z-10 bg-paper/65 dark:bg-paper/85" />
          <div
            className={`${shell} flex min-h-[540px] flex-col items-center justify-center py-16 text-center sm:min-h-[610px] sm:py-20`}
          >
            <h1
              id="hero-title"
              className="max-w-[900px] text-balance font-display text-[clamp(2.7rem,6.3vw,5.4rem)] font-semibold leading-[1.06] tracking-display"
            >
              A little more clarity.
              <br />
              <span className="text-leaf-deep">A healthier everyday.</span>
            </h1>
            <p className="mt-7 max-w-[570px] text-pretty text-lg leading-relaxed text-ink sm:text-xl">
              Your personal routine. Your professional practice. Your next step in care. Find your
              space in Nourish.
            </p>
            <Button
              className="mt-8 min-h-12 px-6 shadow-none dark:text-paper"
              render={<Link href="#spaces" />}
            >
              Find your space <ArrowDown size={17} />
            </Button>
            <p className="mt-5 flex items-center gap-2 text-sm text-ink-soft">
              <LockKeyhole size={14} /> One account. Separate, private spaces.
            </p>
          </div>
        </section>

        <section
          id="spaces"
          className={`${shell} scroll-mt-8 py-16 sm:py-20`}
          aria-labelledby="spaces-title"
        >
          <header className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2
              id="spaces-title"
              className="max-w-xl text-balance font-display text-3xl font-semibold leading-tight tracking-heading sm:text-4xl"
            >
              Three spaces. All part of you.
            </h2>
            <p className="max-w-[46ch] text-ink-soft">
              Move between your own wellness, your professional work, and your care. Each keeps its
              own boundaries.
            </p>
          </header>
          <div className="grid border-y border-line-strong lg:grid-cols-3">
            {contexts.map(({ href, icon: Icon, title, body, cta, note }) => (
              <Link
                className="relative flex min-h-[210px] flex-col overflow-hidden border-b border-line-strong p-[28px_26px] last:border-b-0 hover:bg-surface lg:min-h-[270px] lg:border-b-0 lg:border-r lg:last:border-r-0"
                href={href}
                key={href}
              >
                <Icon className="size-7 text-leaf" />
                <h3 className="mb-2.5 mt-[35px] text-[28px] tracking-heading lg:mt-[60px]">
                  {title}
                </h3>
                <p className="m-0 max-w-[32ch] flex-1 text-ink-soft">{body}</p>
                {note && <p className="mt-4 text-xs text-ink-soft">{note}</p>}
                <span className="mt-[22px] inline-flex items-center gap-2 font-[750] text-leaf">
                  {cta} <ArrowRight size={16} />
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section
          id="features"
          className="scroll-mt-8 bg-surface-strong py-16 sm:py-24"
          aria-labelledby="features-title"
        >
          <div className={shell}>
            <h2
              id="features-title"
              className="mb-8 max-w-2xl text-balance font-display text-3xl font-semibold tracking-heading sm:text-5xl"
            >
              Support that fits the part you play.
            </h2>
            <FeatureTour>
              <TabsList
                aria-label="Explore tools by space"
                className="mb-9 w-full max-w-lg !h-12 bg-paper"
              >
                {contexts.map((context) => (
                  <TabsTrigger
                    key={context.title}
                    value={context.title.toLowerCase()}
                    className="px-3"
                  >
                    {context.title}
                  </TabsTrigger>
                ))}
              </TabsList>
              {tools.map((tool) => (
                <TabsContent key={tool.value} value={tool.value}>
                  <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
                    <div>
                      <h3 className="max-w-lg text-balance font-display text-3xl font-semibold leading-tight tracking-heading sm:text-4xl">
                        {tool.title}
                      </h3>
                      <p className="mt-5 max-w-[52ch] text-base leading-relaxed text-ink-soft">
                        {tool.description}
                      </p>
                      <ul className="my-7 space-y-3 text-base">
                        {tool.points.map((point) => (
                          <li key={point} className="flex items-start gap-3">
                            <Check className="mt-1 size-4 shrink-0 text-leaf" />
                            {point}
                          </li>
                        ))}
                      </ul>
                      <Button variant="secondary" render={<Link href={tool.href} />}>
                        {tool.cta}
                        <ArrowRight size={16} />
                      </Button>
                    </div>
                    <Card className="p-6 sm:p-8">
                      <div className="mb-7 flex items-center justify-between gap-3">
                        <span className="font-display text-lg font-semibold">{tool.preview}</span>
                        <BookOpenCheck className="size-5 shrink-0 text-leaf" />
                      </div>
                      <div className="divide-y divide-line">
                        {tool.rows.map((row) => (
                          <div key={row.title} className="py-5 first:pt-0">
                            <Badge tone="ready">{row.label}</Badge>
                            <h4 className="mb-1 mt-3 text-lg font-semibold">{row.title}</h4>
                            <p className="text-sm text-ink-soft">{row.body}</p>
                          </div>
                        ))}
                      </div>
                      <p className="border-t border-line pt-4 text-xs text-ink-soft">{tool.note}</p>
                    </Card>
                  </div>
                </TabsContent>
              ))}
            </FeatureTour>
          </div>
        </section>

        <section
          id="how-it-works"
          className={`${shell} grid scroll-mt-8 gap-10 py-20 sm:py-24 lg:grid-cols-[0.9fr_1.1fr] lg:gap-24`}
          aria-labelledby="workflow-title"
        >
          <div>
            <h2
              id="workflow-title"
              className="text-balance font-display text-3xl font-semibold leading-tight tracking-heading sm:text-5xl"
            >
              Good care has a clear path.
            </h2>
            <p className="mt-6 max-w-[44ch] text-lg text-ink-soft">
              AI can help with a first draft. Your professional brings the judgment. You receive the
              approved plan.
            </p>
            <Link
              href="/pro/demo"
              className="mt-7 inline-flex min-h-11 items-center gap-2 font-semibold text-leaf"
            >
              See the professional workspace <ArrowRight size={16} />
            </Link>
          </div>
          <ol className="divide-y divide-line border-y border-line">
            {[
              {
                title: "Start with approved knowledge",
                body: "Professionals choose the files and sources that can inform a plan.",
              },
              {
                title: "Review the draft and its sources",
                body: "Source links keep the reasoning visible. Professionals can check and edit before sharing.",
              },
              {
                title: "Publish, then keep in touch",
                body: "Clients receive approved plans, complete check-ins, and share updates through their portal.",
              },
            ].map((step, index) => (
              <li key={step.title} className="flex gap-5 py-7">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-leaf-soft text-sm font-semibold text-leaf-deep">
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-xl font-semibold tracking-[-0.02em]">{step.title}</h3>
                  <p className="mt-2 text-ink-soft">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section
          className={`${shell} mb-20 border-t border-line pt-12`}
          aria-labelledby="privacy-title"
        >
          <div className="grid gap-8 md:grid-cols-[1fr_1fr] md:gap-20">
            <div>
              <ShieldCheck className="mb-5 size-8 text-leaf" />
              <h2
                id="privacy-title"
                className="font-display text-3xl font-semibold tracking-heading"
              >
                Your space stays yours.
              </h2>
              <p className="mt-4 max-w-lg text-ink-soft">
                Your personal history, professional workspace, and client relationships stay
                separate, even when you use all three.
              </p>
            </div>
            <div className="flex flex-col justify-center gap-6">
              <p className="flex items-start gap-3">
                <LockKeyhole className="mt-1 size-5 shrink-0 text-leaf" />
                <span>
                  <strong className="block font-semibold">
                    Drafts stay private until approval.
                  </strong>
                  <span className="text-ink-soft">
                    Clients see the material their professional publishes.
                  </span>
                </span>
              </p>
              <p className="flex items-start gap-3">
                <MessageCircle className="mt-1 size-5 shrink-0 text-leaf" />
                <span>
                  <strong className="block font-semibold">
                    Care stays with the right relationship.
                  </strong>
                  <span className="text-ink-soft">
                    Plans, messages, and check-ins belong to their own client portal.
                  </span>
                </span>
              </p>
            </div>
          </div>
        </section>
        <section className="bg-leaf-soft px-5 py-16 text-center">
          <h2 className="text-balance font-display text-3xl font-semibold tracking-heading sm:text-4xl">
            Where will you start?
          </h2>
          <p className="mt-4 text-ink-soft">
            A daily routine, a client plan, or your next check-in.
          </p>
          <Button className="mt-7 shadow-none dark:text-paper" render={<Link href="#spaces" />}>
            Choose your space <ArrowRight size={16} />
          </Button>
        </section>
      </main>
      <footer
        className={`${shell} flex flex-col justify-between gap-5 py-8 text-detail text-ink-soft sm:flex-row`}
      >
        <span>© 2026 Nourish</span>
        <span>Wellness support, not diagnosis or emergency care.</span>
      </footer>
    </div>
  );
}
