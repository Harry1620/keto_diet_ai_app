import { ClientInvitationForm } from "@/components/features/client-invitation-form";
import { PortalShell } from "@/components/shells/portal-shell";
import { requirePortal } from "@/lib/identity/server";
import { professionalNav } from "@/lib/navigation";

export default async function ProfessionalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const account = await requirePortal("professional", workspaceSlug);
  return (
    <PortalShell
      contextLabel={
        account?.workspaces.find((w) => w?.slug === workspaceSlug)?.name ?? "Nourish Studio"
      }
      contextDetail="Professional workspace"
      switcher={
        account
          ? account.workspaces.flatMap((w) =>
              w
                ? [{ href: `/pro/${w.slug}`, label: w.name, detail: "Professional workspace" }]
                : [],
            )
          : [
              {
                href: `/pro/${workspaceSlug}`,
                label: "Nourish Studio",
                detail: "Professional workspace",
              },
            ]
      }
      nav={professionalNav(workspaceSlug)}
      accent="professional"
      demo={!account}
    >
      {account && <ClientInvitationForm workspaceSlug={workspaceSlug} />}
      {children}
    </PortalShell>
  );
}
