import { ArrowLeft, Check, Leaf } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { BrandMark } from "@/components/site/brand-mark";
import "./auth-shell.css";

type AuthStage = "sign-in" | "sign-up" | "profile" | "workspace";

export function AuthShell({
  children,
  title,
  description,
  stage = "sign-in",
}: {
  children: React.ReactNode;
  title: string;
  description: string;
  stage?: AuthStage;
}) {
  const step = stage === "sign-up" ? 0 : stage === "profile" ? 1 : 2;
  return (
    <main className="auth-shell" data-stage={stage} data-layout="fullscreen">
      <div className="auth-background" aria-hidden="true">
        <Image
          src="/images/nourish-keto-table.png"
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="auth-background-image"
        />
      </div>
      <section className="auth-main" aria-labelledby="auth-title">
        <header className="auth-navigation">
          <BrandMark />
          <Link href="/" className="auth-home">
            <ArrowLeft size={14} aria-hidden="true" />
            Back to home
          </Link>
        </header>
        <div className="auth-content">
          {stage !== "sign-in" && (
            <ol className="auth-progress" aria-label="Account setup progress">
              {["Account", "Profile", "Workspace"].map((label, index) => (
                <li
                  key={label}
                  data-complete={index < step}
                  aria-current={index === step ? "step" : undefined}
                >
                  <span className="auth-step-number">
                    {index < step ? <Check size={12} aria-hidden="true" /> : index + 1}
                  </span>
                  <span>{label}</span>
                </li>
              ))}
            </ol>
          )}
          <h1 id="auth-title" className="auth-title">
            {title}
          </h1>
          <p className="auth-description">{description}</p>
          <div className="auth-form-area">{children}</div>
        </div>
        <footer className="auth-footer">
          <Leaf size={14} aria-hidden="true" />
          <span>Personal wellness. Professional care.</span>
        </footer>
      </section>
    </main>
  );
}
