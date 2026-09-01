import { PortalShell } from "@/components/shells/portal-shell";
import { clientNav } from "@/lib/navigation";

export default async function ClientLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ relationshipId: string }>;
}) {
  const { relationshipId } = await params;
  return (
    <PortalShell
      contextLabel="Dr. Ananya"
      contextDetail="Nutrition program"
      nav={clientNav(relationshipId)}
      accent="client"
    >
      {children}
    </PortalShell>
  );
}
