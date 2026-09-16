import { ClientSwitcher } from "@/components/features/client-switcher";
import { PortalShell } from "@/components/shells/portal-shell";
import { caseloadOptions } from "@/features/clients/caseload";
import { activeClientId } from "@/lib/identity/active-client";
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
  const clients = await caseloadOptions(workspaceSlug, !account);
  return (
    <PortalShell
      // The workspace is never switched from here, so its name only labels the
      // navigation. The header control picks the client the portal is scoped to.
      contextLabel={
        account?.workspaces.find((w) => w?.slug === workspaceSlug)?.name ?? "Nourish Studio"
      }
      switcherSlot={
        <ClientSwitcher
          clients={clients}
          demo={!account}
          selectedId={await activeClientId(clients)}
          workspaceSlug={workspaceSlug}
        />
      }
      nav={professionalNav(workspaceSlug)}
      accent="professional"
      demo={!account}
    >
      {children}
    </PortalShell>
  );
}
