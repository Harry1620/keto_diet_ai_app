"use client";

import { Upload } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { BloodReportField } from "@/features/meal/components/blood-report-field";
import type { PlanIntake } from "@/features/meal/use-meal-plan";

export type PlanFormDefaults = {
  age: string;
  gender: PlanIntake["profile"]["gender"];
  heightCm: string;
  weightKg: string;
  goal: PlanIntake["goal"];
  dietType: PlanIntake["dietType"];
};

export const emptyPlanFormDefaults: PlanFormDefaults = {
  age: "",
  gender: "female",
  heightCm: "",
  weightKg: "",
  goal: "weightLoss",
  dietType: "ketoVegetarian",
};

export function MealPlanForm({
  defaults = emptyPlanFormDefaults,
  busy,
  error,
  onSubmit,
}: {
  defaults?: PlanFormDefaults;
  busy: boolean;
  error: string;
  onSubmit: (intake: PlanIntake) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [values, setValues] = useState<PlanFormDefaults>(defaults);

  function update<Key extends keyof PlanFormDefaults>(key: Key, value: PlanFormDefaults[Key]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  return (
    <Card
      className="grid gap-0"
      render={
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!file) {
              setFileError("Choose a blood report PDF.");
              return;
            }
            onSubmit({
              report: file,
              profile: {
                age: Number(values.age),
                gender: values.gender,
                heightCm: Number(values.heightCm),
                weightKg: Number(values.weightKg),
              },
              goal: values.goal,
              dietType: values.dietType,
            });
          }}
        />
      }
    >
      <h2 className="flex items-center gap-2.5 text-xl">
        <Upload aria-hidden="true" size={20} className="text-leaf" />
        Plan details
      </h2>
      <Separator className="my-[18px]" />

      <div className="grid gap-[18px] md:grid-cols-3">
        <div className="md:col-span-2">
          <BloodReportField
            file={file}
            error={fileError}
            onSelect={setFile}
            onError={setFileError}
          />
        </div>
        <Label htmlFor="plan-age" className="content-start">
          Age
          <Input
            id="plan-age"
            type="number"
            inputMode="numeric"
            min={18}
            max={120}
            required
            value={values.age}
            onChange={(event) => update("age", event.target.value)}
          />
        </Label>
        <Label htmlFor="plan-gender">
          Gender
          <Select
            id="plan-gender"
            value={values.gender}
            onChange={(event) => update("gender", event.target.value as PlanFormDefaults["gender"])}
          >
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
          </Select>
        </Label>
        <Label htmlFor="plan-height">
          Height (cm)
          <Input
            id="plan-height"
            type="number"
            inputMode="numeric"
            min={100}
            max={250}
            required
            value={values.heightCm}
            onChange={(event) => update("heightCm", event.target.value)}
          />
        </Label>
        <Label htmlFor="plan-weight">
          Weight (kg)
          <Input
            id="plan-weight"
            type="number"
            inputMode="numeric"
            min={30}
            max={350}
            required
            value={values.weightKg}
            onChange={(event) => update("weightKg", event.target.value)}
          />
        </Label>
        <Label htmlFor="plan-goal">
          Goal
          <Select
            id="plan-goal"
            value={values.goal}
            onChange={(event) => update("goal", event.target.value as PlanFormDefaults["goal"])}
          >
            <option value="weightLoss">Weight loss</option>
            <option value="maintenance">Maintenance</option>
            <option value="weightGain">Weight gain</option>
          </Select>
        </Label>
        <Label htmlFor="plan-diet">
          Diet
          <Select
            id="plan-diet"
            value={values.dietType}
            onChange={(event) =>
              update("dietType", event.target.value as PlanFormDefaults["dietType"])
            }
          >
            <option value="ketoVegetarian">Keto vegetarian</option>
            <option value="ketoNonVegetarian">Keto non-vegetarian</option>
            <option value="ketoVegan">Keto vegan</option>
          </Select>
        </Label>
      </div>

      <p aria-live="polite" className="mt-[18px] min-h-5 text-[13px] font-semibold text-danger">
        {error}
      </p>
      <Button type="submit" disabled={busy} className="w-full">
        {busy ? "Building your week…" : "Generate plan"}
      </Button>
    </Card>
  );
}
