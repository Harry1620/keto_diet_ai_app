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
      switcher={
        account
          ? account.workspaces.flatMap((w) =>
              w ? [{ href: `/pro/${w.slug}`, label: w.name }] : [],
            )
          : [{ href: `/pro/${workspaceSlug}`, label: "Nourish Studio" }]
      }
      nav={professionalNav(workspaceSlug)}
      accent="professional"
      demo={!account}
    >
      {children}
    </PortalShell>
  );
}
