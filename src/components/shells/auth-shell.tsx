import Link from "next/link";
import { BrandMark } from "@/components/site/brand-mark";

export function AuthShell({
  children,
  title,
  description,
}: {
  children: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <Link href="/">
          <BrandMark />
        </Link>
        <div className="auth-content">
          <h1>{title}</h1>
          <p>{description}</p>
          {children}
        </div>
      </section>
      <aside className="auth-visual">
        <blockquote>Care becomes clearer when the whole person stays visible.</blockquote>
      </aside>
    </main>
  );
}
