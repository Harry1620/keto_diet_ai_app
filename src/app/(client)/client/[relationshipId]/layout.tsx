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
  // The portal belongs to the professional the client is working with, so the header
  // names them rather than repeating the portal type. requirePortal has already
  // matched the id against the account's own relationships.
  const relationship = account?.relationships.find((r) => r._id === relationshipId);
  return (
    <PortalShell
      contextLabel={relationship ? relationship.professionalName : "Dr. Ananya"}
      switcher={
        account
          ? account.relationships.map((r) => ({
              href: `/client/${r._id}`,
              label: r.professionalName,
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
