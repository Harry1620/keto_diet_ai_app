import type { Metadata } from "next";
import { MentalWellness } from "@/components/features/mental/mental-wellness";
import { ReflectionForm } from "@/components/features/reflection-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeading } from "@/components/ui/page-heading";

export const metadata: Metadata = { title: "Mental wellness" };

export default function MentalPage() {
  return (
    <>
      <PageHeading
        title="Notice first. Judge less."
        description="A private check-in for patterns that numbers cannot capture."
      />
      <MentalWellness>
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
      </MentalWellness>
    </>
  );
}
