import { PortalShell } from "@/components/shells/portal-shell";
import { requirePortal } from "@/lib/identity/server";
import { clientNav } from "@/lib/navigation";

export default async function ClientLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ relationshipId: string }>;
}) {
  const { relationshipId } = await params;
  const account = await requirePortal("client", relationshipId);
  return (
    <PortalShell
      contextLabel={account ? "Client" : "Dr. Ananya"}
      switcher={
        account
          ? account.relationships.map((r) => ({
              href: `/client/${r._id}`,
              label: r.workspaceName,
            }))
          : [{ href: `/client/${relationshipId}`, label: "Dr. Ananya" }]
      }
      nav={clientNav(relationshipId)}
      accent="client"
      demo={!account}
    >
      {children}
    </PortalShell>
  );
}
