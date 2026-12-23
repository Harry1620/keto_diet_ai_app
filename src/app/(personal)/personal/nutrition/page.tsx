import type { Metadata } from "next";
import { NutritionWorkspace } from "@/components/nutrition/nutrition-workspace";

export const metadata: Metadata = { title: "Nutrition" };

export default function NutritionPage() {
  return <NutritionWorkspace />;
}
