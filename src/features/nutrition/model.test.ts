import { describe, expect, it } from "vitest";
import {
  dateKey,
  dayAt,
  emptyWeek,
  groceryList,
  nutritionWeekSchema,
  replaceMeal,
  sampleWeek,
  weekKeySchema,
  weekStart,
} from "./model";

describe("nutrition weeks", () => {
  it("keeps Sunday in the previous Monday's week across years", () => {
    expect(weekStart(new Date(2027, 0, 3, 23))).toBe("2026-12-28");
    expect(dateKey(dayAt("2026-12-28", 7))).toBe("2027-01-04");
    expect(weekKeySchema.safeParse("2026-02-30").success).toBe(false);
    expect(weekKeySchema.safeParse("2026-09-11").success).toBe(false);
    expect(weekKeySchema.safeParse("2026-09-07").success).toBe(true);
  });
  it("counts each ingredient once per meal and merges case differences", () => {
    const plan = emptyWeek();
    plan.days[0][0] = { name: "First", ingredients: ["Eggs", "eggs", "Spinach"], nutrition: "" };
    plan.days[1][0] = { name: "Second", ingredients: [" eggs "], nutrition: "" };
    expect(groceryList(plan)).toEqual([
      { key: "eggs", name: "Eggs", meals: 2 },
      { key: "spinach", name: "Spinach", meals: 1 },
    ]);
  });
  it("removes stale grocery checks when the last meal using an ingredient is removed", () => {
    let plan = emptyWeek();
    plan.days[0][0] = { name: "Eggs", ingredients: ["Eggs"], nutrition: "" };
    plan.checked = ["eggs"];
    plan = replaceMeal(plan, 0, 0, null);
    expect(plan.checked).toEqual([]);
    expect(groceryList(plan)).toEqual([]);
  });
  it("validates stored shapes and bounds rather than trusting browser or client JSON", () => {
    expect(nutritionWeekSchema.safeParse(sampleWeek()).success).toBe(true);
    expect(nutritionWeekSchema.safeParse({ ...emptyWeek(), days: [] }).success).toBe(false);
    expect(nutritionWeekSchema.safeParse({ ...emptyWeek(), notes: "x".repeat(2001) }).success).toBe(
      false,
    );
    const plan = emptyWeek();
    plan.days[0][0] = { name: " ", ingredients: [], nutrition: "" };
    expect(nutritionWeekSchema.safeParse(plan).success).toBe(false);
  });
});
