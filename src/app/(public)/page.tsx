import {
  ArrowRight,
  BookOpenCheck,
  Check,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/providers/theme-toggle";
import { BrandMark } from "@/components/site/brand-mark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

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
    icon: Sparkles,
    title: "Professional",
    body: "Clients, approved knowledge, notes, check-ins, drafts, and publication controls.",
    cta: "View workspace",
  },
  {
    href: "/client/demo",
    icon: HeartHandshake,
    title: "Client",
    body: "Published plans, progress, tasks, messages, and structured check-ins.",
    cta: "View client portal",
  },
];

const evidence = [
  { label: "Protein target", locator: "p.12" },
  { label: "Meal timing", locator: "p.19" },
  { label: "Recovery note", locator: "14:08" },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-hidden bg-paper">
      <nav className={`${shell} flex h-[72px] items-center justify-between sm:h-[84px]`}>
        <BrandMark />
        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <Button
            variant="secondary"
            className="hidden sm:inline-flex"
            render={<Link href="/sign-in" />}
          >
            Sign in
          </Button>
          <Button render={<Link href="/personal" />}>Open demo</Button>
        </div>
      </nav>

      <section
        className={`${shell} grid items-center gap-5 pb-[72px] pt-11 sm:pb-[90px] lg:min-h-[660px] lg:grid-cols-[minmax(0,1.05fr)_minmax(420px,0.95fr)] lg:gap-[70px] lg:pb-[90px] lg:pt-[62px]`}
      >
        <div className="relative z-[2]">
          <h1 className="m-0 max-w-[760px] text-pretty font-display text-[clamp(2.8rem,15vw,4.4rem)] font-[720] leading-[0.95] tracking-[-0.04em] sm:text-[clamp(3.2rem,7vw,6rem)]">
            Wellness plans that know <span className="text-leaf">where they came from.</span>
          </h1>
          <p className="mt-7 max-w-[62ch] text-base text-ink-soft sm:text-[19px]">
            Private tools for your own routine. Evidence-backed workspaces for professionals. Clear,
            approved plans for clients.
          </p>
          <div className="mt-[34px] flex flex-wrap gap-3 [&>*]:w-full sm:[&>*]:w-auto">
            <Button render={<Link href="/personal" />}>
              Explore Personal <ArrowRight size={17} />
            </Button>
            <Button variant="secondary" render={<Link href="/pro/demo" />}>
              View professional workspace
            </Button>
          </div>
          <div className="mt-10 flex flex-wrap gap-[22px] text-[13px] font-[650] text-ink-soft [&_svg]:w-4 [&_svg]:text-leaf">
            <span className="flex items-center gap-2">
              <ShieldCheck /> Tenant-scoped records
            </span>
            <span className="flex items-center gap-2">
              <BookOpenCheck /> Source-linked drafts
            </span>
            <span className="flex items-center gap-2">
              <Check /> Professional approval
            </span>
          </div>
        </div>

        {/* Expressive landing illustration. Organic blobs and lift belong here only. */}
        <div
          className="relative isolate -mx-3.5 min-h-[460px] sm:mx-0 lg:min-h-[540px] before:absolute before:inset-x-[-5%] before:inset-y-[2%] before:-z-20 before:-rotate-[5deg] before:rounded-[44%_56%_50%_44%] before:bg-[linear-gradient(150deg,color-mix(in_srgb,var(--leaf)_92%,white),#21a878_58%,var(--indigo))] before:content-[''] sm:before:inset-[2%_-15%_4%_0] after:absolute after:inset-[9%_-10%_10%_8%] after:-z-10 after:rotate-[8deg] after:rounded-[44%_52%_42%_58%] after:border after:border-white/[0.38] after:content-['']"
          aria-label="Illustrative care plan preview"
          role="img"
        >
          <div className="absolute inset-[72px_68px] -rotate-[11deg] rounded-[46%_54%_50%_45%] border-2 border-dashed border-white/[0.48]" />
          <article className="absolute right-[18px] top-14 w-[230px] animate-settle rounded-xl bg-surface p-[18px] shadow-object sm:inset-[86px_36px_auto_auto] sm:w-[250px]">
            <h2 className="m-0 text-xl tracking-[-0.025em]">Weekly plan review</h2>
            <p className="mt-[5px] text-[13px] text-ink-soft">3 source-backed updates ready</p>
            <div className="mt-[18px] flex items-center justify-between">
              <strong className="text-[26px] tabular-nums">86%</strong>
              <Badge tone="ready">Covered</Badge>
            </div>
          </article>
          <article className="absolute bottom-20 left-2 w-[250px] animate-settle rounded-xl bg-[#f2ecff] p-[22px] text-[#252256] shadow-object [animation-delay:80ms] dark:bg-[#282859] dark:text-[#f1f0ff] sm:inset-[auto_auto_70px_8px] sm:w-[290px]">
            <h2 className="mb-3.5 mt-0 text-[17px]">Evidence trail</h2>
            {evidence.map((item) => (
              <div
                className="grid grid-cols-[10px_1fr_auto] items-center gap-2.5 border-t border-[rgb(77_80_168/0.16)] py-2.5 text-[13px]"
                key={item.label}
              >
                <i className="size-2 rounded-full bg-indigo" />
                <span>{item.label}</span>
                <b className="tabular-nums">{item.locator}</b>
              </div>
            ))}
          </article>
          <p className="absolute bottom-4 right-[5px] max-w-[190px] rotate-[4deg] rounded-[13px] bg-[#173b2f] px-[15px] py-[13px] text-xs leading-[1.45] text-[#dff7ec] sm:bottom-[26px] sm:right-1">
            Draft stays private until professional approval.
          </p>
        </div>
      </section>

      <section className={`${shell} mb-[100px]`}>
        <header className="mb-[25px] flex flex-col items-start justify-between gap-[30px] md:flex-row md:items-end">
          <h2 className="m-0 max-w-[660px] text-[2.2rem] tracking-[-0.035em] leading-[1.02] sm:text-[clamp(2rem,4vw,3.6rem)]">
            Move between contexts without becoming a different person.
          </h2>
          <p className="m-0 max-w-[46ch] text-ink-soft">
            One account can hold private history, staff memberships, and client relationships. Each
            context keeps its own boundaries.
          </p>
        </header>
        <div className="grid border-y border-line-strong lg:grid-cols-[1.1fr_0.9fr_0.9fr]">
          {contexts.map(({ href, icon: Icon, title, body, cta }) => (
            <Link
              className="relative min-h-[210px] overflow-hidden border-b border-line-strong p-[28px_26px] last:border-b-0 hover:bg-surface lg:min-h-[270px] lg:border-b-0 lg:border-r lg:last:border-r-0"
              href={href}
              key={href}
            >
              <Icon className="size-7 text-leaf" />
              <h3 className="mb-2.5 mt-[35px] text-[28px] tracking-[-0.03em] lg:mt-[60px]">
                {title}
              </h3>
              <p className="m-0 max-w-[32ch] text-ink-soft">{body}</p>
              <span className="mt-[22px] inline-flex items-center gap-2 font-[750] text-leaf">
                {cta} <ArrowRight size={16} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <footer
        className={`${shell} flex flex-col justify-between gap-5 border-t border-line pb-11 pt-8 text-[13px] text-ink-soft sm:flex-row`}
      >
        <span>© 2026 Nourish</span>
        <span>Wellness support, not diagnosis or emergency care.</span>
      </footer>
    </div>
  );
}
