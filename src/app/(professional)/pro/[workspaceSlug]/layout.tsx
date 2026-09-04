import { PortalShell } from "@/components/shells/portal-shell";
import { professionalNav } from "@/lib/navigation";

export default async function ProfessionalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  return (
    <PortalShell
      contextLabel="Nourish Studio"
      contextDetail="Professional workspace"
      nav={professionalNav(workspaceSlug)}
      accent="professional"
    >
      {children}
    </PortalShell>
  );
}
