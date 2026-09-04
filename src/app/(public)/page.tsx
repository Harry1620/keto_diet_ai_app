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

export default function LandingPage() {
  return (
    <div className="landing">
      <nav className="landing-nav">
        <BrandMark />
        <div className="landing-nav-actions">
          <ThemeToggle />
          <Link className="button button-secondary" href="/sign-in">
            Sign in
          </Link>
          <Link className="button button-primary" href="/personal">
            Open demo
          </Link>
        </div>
      </nav>

      <section className="landing-hero">
        <div className="landing-copy">
          <h1>
            Wellness plans that know <span>where they came from.</span>
          </h1>
          <p>
            Private tools for your own routine. Evidence-backed workspaces for professionals. Clear,
            approved plans for clients.
          </p>
          <div className="landing-actions">
            <Link className="button button-primary" href="/personal">
              Explore Personal <ArrowRight size={17} />
            </Link>
            <Link className="button button-secondary" href="/pro/demo">
              View professional workspace
            </Link>
          </div>
          <div className="landing-proof">
            <span>
              <ShieldCheck /> Tenant-scoped records
            </span>
            <span>
              <BookOpenCheck /> Source-linked drafts
            </span>
            <span>
              <Check /> Professional approval
            </span>
          </div>
        </div>

        <div className="care-map" aria-label="Illustrative care plan preview" role="img">
          <div className="map-thread" />
          <article className="map-focus">
            <h2>Weekly plan review</h2>
            <p>3 source-backed updates ready</p>
            <div className="map-focus-row">
              <strong>86%</strong>
              <span className="status-badge status-ready">Covered</span>
            </div>
          </article>
          <article className="map-list">
            <h2>Evidence trail</h2>
            <div className="map-list-item">
              <i />
              <span>Protein target</span>
              <b>p.12</b>
            </div>
            <div className="map-list-item">
              <i />
              <span>Meal timing</span>
              <b>p.19</b>
            </div>
            <div className="map-list-item">
              <i />
              <span>Recovery note</span>
              <b>14:08</b>
            </div>
          </article>
          <p className="map-note">Draft stays private until professional approval.</p>
        </div>
      </section>

      <section className="landing-contexts">
        <header>
          <h2>Move between contexts without becoming a different person.</h2>
          <p>
            One account can hold private history, staff memberships, and client relationships. Each
            context keeps its own boundaries.
          </p>
        </header>
        <div className="context-rail">
          <Link className="context-link" href="/personal">
            <UserRound />
            <h3>Personal</h3>
            <p>Meals, mental wellness, sports readiness, goals, and blood reports owned by you.</p>
            <span>
              Open Personal <ArrowRight size={16} />
            </span>
          </Link>
          <Link className="context-link" href="/pro/demo">
            <Sparkles />
            <h3>Professional</h3>
            <p>Clients, approved knowledge, notes, check-ins, drafts, and publication controls.</p>
            <span>
              View workspace <ArrowRight size={16} />
            </span>
          </Link>
          <Link className="context-link" href="/client/demo">
            <HeartHandshake />
            <h3>Client</h3>
            <p>Published plans, progress, tasks, messages, and structured check-ins.</p>
            <span>
              View client portal <ArrowRight size={16} />
            </span>
          </Link>
        </div>
      </section>

      <footer className="landing-footer">
        <span>© 2026 Nourish</span>
        <span>Wellness support, not diagnosis or emergency care.</span>
      </footer>
    </div>
  );
}
