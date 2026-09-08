import { ReflectionForm } from "@/components/features/reflection-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeading } from "@/components/ui/page-heading";

export default function MentalPage() {
  return (
    <>
      <PageHeading
        title="Notice first. Judge less."
        description="A private check-in for patterns that numbers cannot capture."
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.6fr)]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Today’s reflection</CardTitle>
              <CardDescription>About two minutes</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ReflectionForm />
          </CardContent>
        </Card>
        <aside className="grid content-start gap-5">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Recent pattern</CardTitle>
                <CardDescription>From your own entries</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4">
              <p className="text-lg leading-relaxed">
                “Afternoon energy is more stable on days with an unrushed lunch.”
              </p>
              <p className="text-sm text-ink-soft">This is an observation, not medical advice.</p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </>
  );
}
