import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeading } from "@/components/ui/page-heading";

const services = [
  { name: "Clerk", detail: "Authentication and organizations" },
  { name: "Convex", detail: "Data, realtime, workflows, file storage" },
  { name: "AI providers", detail: "Parsing, scraping, transcription" },
];

export default function SettingsPage() {
  return (
    <>
      <PageHeading
        title="Workspace controls."
        description="Organization details, team access, and future integration status."
      />
      <div className="grid max-w-[900px] gap-[18px]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Workspace identity</CardTitle>
              <CardDescription>Shown to clients and team members.</CardDescription>
            </div>
          </CardHeader>
          <form className="grid grid-cols-1 gap-[18px] sm:grid-cols-2">
            <Label htmlFor="workspace-name">
              Workspace name
              <Input id="workspace-name" defaultValue="Nourish Studio" />
            </Label>
            <Label htmlFor="workspace-contact">
              Public contact
              <Input id="workspace-contact" defaultValue="hello@nourish.example" type="email" />
            </Label>
            <div className="col-span-full">
              <Button type="button">Save changes</Button>
            </div>
          </form>
        </Card>
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Services</CardTitle>
              <CardDescription>Code contracts exist; credentials connect later.</CardDescription>
            </div>
          </CardHeader>
          <div className="grid">
            {services.map((service) => (
              <div
                className="flex items-center justify-between gap-4 border-t border-line py-4 first:border-t-0"
                key={service.name}
              >
                <span>
                  <strong className="block">{service.name}</strong>
                  <small className="mt-0.5 block text-ink-soft">{service.detail}</small>
                </span>
                <Badge tone="quiet">Not connected</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
