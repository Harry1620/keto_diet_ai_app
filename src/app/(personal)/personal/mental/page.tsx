import { ReflectionForm } from "@/components/features/reflection-form";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeading } from "@/components/ui/page-heading";

export default function MentalPage() {
  return (
    <>
      <PageHeading
        title="Notice first. Judge less."
        description="A private check-in for patterns that numbers cannot capture."
      />
      <div className="grid grid-cols-1 gap-[22px] md:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.6fr)]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Today’s reflection</CardTitle>
              <CardDescription>September 2 · about two minutes</CardDescription>
            </div>
          </CardHeader>
          <ReflectionForm />
        </Card>
        <aside className="grid content-start gap-[18px]">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Recent pattern</CardTitle>
                <CardDescription>From your own entries</CardDescription>
              </div>
            </CardHeader>
            <p className="mb-[18px] mt-2 text-[22px] font-[650] leading-[1.35] tracking-[-0.025em]">
              “Afternoon energy is more stable on days with an unrushed lunch.”
            </p>
            <p className="text-[13px] text-ink-soft">This is an observation, not medical advice.</p>
          </Card>
        </aside>
      </div>
    </>
  );
}
