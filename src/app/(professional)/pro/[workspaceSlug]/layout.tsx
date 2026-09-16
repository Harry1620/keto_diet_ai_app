import { ClientSwitcher } from "@/components/features/client-switcher";
import { PortalShell } from "@/components/shells/portal-shell";
import { professionalScope } from "@/features/clients/caseload";
import { professionalNav } from "@/lib/navigation";

export default async function ProfessionalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const { account, clients, client, demo } = await professionalScope(workspaceSlug);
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
          demo={demo}
          selectedId={client?.id}
          workspaceSlug={workspaceSlug}
        />
      }
      nav={professionalNav(workspaceSlug)}
      accent="professional"
      demo={demo}
    >
      {children}
    </PortalShell>
  );
}
