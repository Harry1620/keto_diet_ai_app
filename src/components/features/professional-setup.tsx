"use client";
import { CreateOrganization, OrganizationSwitcher, useOrganization } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { finishProfessionalSetup } from "@/app/(auth)/onboarding/actions";
import { authAppearance } from "@/components/features/auth-appearance";
import { Button } from "@/components/ui/button";

export function ProfessionalSetup() {
  const { organization, membership, isLoaded } = useOrganization();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  if (!isLoaded) return <p role="status">Loading your workspace…</p>;
  return (
    <div className="grid gap-5">
      <OrganizationSwitcher
        appearance={authAppearance}
        hidePersonal
        afterSelectOrganizationUrl="/professional-setup"
        afterCreateOrganizationUrl="/professional-setup"
      />
      {organization && membership?.role === "org:admin" ? (
        <>
          <p>
            Continue with <strong>{organization.name}</strong>.
          </p>
          <Button
            disabled={pending}
            onClick={() => {
              setError("");
              startTransition(async () => {
                try {
                  const result = await finishProfessionalSetup(organization.name);
                  if (result.error) setError(result.error);
                  else if (result.slug) {
                    router.push(`/pro/${result.slug}`);
                    router.refresh();
                  }
                } catch {
                  setError("Couldn't finish setup. Please try again.");
                }
              });
            }}
          >
            {pending ? "Setting up…" : "Open professional workspace"}
          </Button>
        </>
      ) : (
        <CreateOrganization
          appearance={authAppearance}
          skipInvitationScreen
          afterCreateOrganizationUrl="/professional-setup"
        />
      )}
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
