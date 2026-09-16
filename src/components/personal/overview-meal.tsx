"use client";

import { Salad } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const sampleMacros = [
  { name: "carbs", label: "Carbs", grams: 18, calories: 72 },
  { name: "protein", label: "Protein", grams: 26, calories: 104 },
  { name: "fat", label: "Fat", grams: 28, calories: 252 },
];
const totalCalories = sampleMacros.reduce((total, macro) => total + macro.calories, 0);

export function OverviewMeal() {
  return (
    <Card
      render={<Link href="/personal/meals" aria-label="View lunch in Meals" />}
      className="flex min-w-0 flex-col transition-colors hover:border-leaf"
    >
      <CardHeader className="items-start gap-2">
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <Salad size={18} className="shrink-0 text-leaf" aria-hidden="true" />
            Lunch
          </CardTitle>
          <CardDescription>Palak paneer bowl</CardDescription>
        </div>
        <Badge render={<time dateTime="13:00" />}>13:00</Badge>
      </CardHeader>
      <CardContent className="grid gap-4">
        <p className="text-sm leading-relaxed text-ink-soft">
          This lunch provides about{" "}
          <strong className="font-semibold text-ink">{totalCalories} kcal</strong>. Most of its
          energy comes from fat, with a moderate amount of protein and relatively few carbs.
        </p>
        <dl className="grid gap-2 text-sm">
          {sampleMacros.map((macro) => (
            <div key={macro.name} className="flex justify-between gap-4">
              <dt className="text-ink-soft">{macro.label}</dt>
              <dd className="font-semibold tabular-nums">{macro.grams}g</dd>
            </div>
          ))}
        </dl>
      </CardContent>
      <CardFooter className="mt-auto pt-5 text-xs text-ink-soft">Leafy greens & seeds</CardFooter>
    </Card>
  );
}
