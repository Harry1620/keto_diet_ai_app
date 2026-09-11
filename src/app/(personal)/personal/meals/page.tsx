"use client";

import { type PlanRecipe, planRecipes } from "@convex/meals/lib/recipes";
import {
  dailyCalories,
  dailyNetCarbs,
  isRecipeAllowed,
  type MealPlan,
  type PlannedDay,
} from "@convex/meals/lib/week";
import { ArrowRightLeft, Check, Copy, FileText, Printer, RotateCcw } from "lucide-react";
import { useState } from "react";
import { MealPlanForm, type PlanFormDefaults } from "@/components/features/meal-plan-form";
import { PlanSnapshot, PlanTargets } from "@/components/features/plan-snapshot";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { demoMealPlan } from "@/features/meals/demo-plan";
import { type PlanIntake, useMealPlan } from "@/features/meals/use-meal-plan";
import { cn } from "@/lib/utils";

const convexConfigured = Boolean(process.env.NEXT_PUBLIC_CONVEX_URL);

const DIET_LABELS: Record<MealPlan["dietType"], string> = {
  ketoVegetarian: "Keto vegetarian",
  ketoNonVegetarian: "Keto non-vegetarian",
  ketoVegan: "Keto vegan",
};

const GOAL_LABELS: Record<MealPlan["goal"], string> = {
  weightLoss: "weight loss",
  maintenance: "maintenance",
  weightGain: "weight gain",
};

function todayDayId() {
  return ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][new Date().getDay()] ?? "mon";
}

/** Dates for the Monday-first week containing the day the plan was generated. */
function weekDates(generatedAt: number) {
  const monday = new Date(generatedAt);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  });
}

function formDefaults(plan: MealPlan): PlanFormDefaults {
  return {
    age: String(plan.profile.age),
    gender: plan.profile.gender,
    heightCm: String(plan.profile.heightCm),
    weightKg: String(plan.profile.weightKg),
    goal: plan.goal,
    dietType: plan.dietType,
  };
}

function PageIntro({ description }: { description: string }) {
  return (
    <div>
      <h1 className="font-display text-3xl font-[750] leading-[1.08] tracking-[-0.035em] sm:text-4xl md:text-5xl">
        <span className="mr-2 font-serif font-normal italic text-leaf-deep">A week</span>
        you can actually follow.
      </h1>
      <p className="mt-2 max-w-[64ch] text-sm text-ink-soft sm:text-base">{description}</p>
    </div>
  );
}

function SwapDialog({
  day,
  slot,
  dietType,
  onClose,
  onApply,
}: {
  day: PlannedDay | null;
  slot: "breakfast" | "dinner";
  dietType: MealPlan["dietType"];
  onClose: () => void;
  onApply: (recipe: PlanRecipe) => void;
}) {
  const options = planRecipes.filter(
    (recipe) => recipe.slot === slot && isRecipeAllowed(recipe, dietType),
  );

  return (
    <Dialog open={day !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Choose a keto alternative</DialogTitle>
          <DialogDescription>
            {slot === "breakfast" ? "Breakfast" : "Dinner"} options that match your diet and carb
            ceiling.
          </DialogDescription>
        </DialogHeader>
        <ul className="grid gap-2 overflow-y-auto p-5">
          {options.map((recipe) => (
            <li key={recipe.id}>
              <button
                type="button"
                onClick={() => onApply(recipe)}
                className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-lg border border-line p-3.5 text-left transition-colors hover:border-leaf hover:bg-leaf-soft"
              >
                <span>
                  <span className="flex items-center gap-2">
                    <strong className="text-sm">{recipe.name}</strong>
                    <Badge>{recipe.category}</Badge>
                  </span>
                  <span className="mt-1 block text-[11px] text-ink-soft">
                    {recipe.carbs}g carbs · {recipe.protein}g protein · {recipe.calories} kcal
                  </span>
                </span>
                <ArrowRightLeft aria-hidden="true" className="size-4 shrink-0 text-ink-soft" />
              </button>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <DialogClose render={<Button variant="quiet">Cancel</Button>} />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function WeekTab({
  days,
  dates,
  dietType,
  onSwap,
}: {
  days: PlannedDay[];
  dates: string[];
  dietType: MealPlan["dietType"];
  onSwap: (dayId: string, slot: "breakfast" | "dinner", recipe: PlanRecipe) => void;
}) {
  const [selectedDayId, setSelectedDayId] = useState(todayDayId);
  const [swapTarget, setSwapTarget] = useState<{
    day: PlannedDay;
    slot: "breakfast" | "dinner";
  } | null>(null);
  const today = todayDayId();

  return (
    <>
      <div className="w-full overflow-x-auto pb-4 pt-1">
        <div className="grid min-w-[980px] grid-cols-[repeat(7,minmax(140px,1fr))] gap-3 lg:min-w-0">
          {days.map((day, index) => {
            const isSelected = selectedDayId === day.id;
            return (
              <article
                key={day.id}
                className={cn(
                  "flex min-h-[310px] flex-col justify-between rounded-xl border p-4 transition-colors",
                  isSelected
                    ? "border-leaf bg-leaf-soft"
                    : "border-line bg-surface hover:border-leaf",
                )}
              >
                <div>
                  <header className="flex items-center justify-between border-b border-line pb-3">
                    <h2 className="text-[15px] font-bold leading-tight">
                      <button
                        type="button"
                        onClick={() => setSelectedDayId(day.id)}
                        aria-pressed={isSelected}
                        className="cursor-pointer text-left"
                      >
                        {day.day} · {dates[index]}
                      </button>
                    </h2>
                    {day.id === today ? <Badge>Today</Badge> : null}
                  </header>

                  {(["breakfast", "dinner"] as const).map((slot) => (
                    <div key={slot} className={slot === "breakfast" ? "mt-4" : "mt-5"}>
                      <span className="mb-1.5 block text-[10.5px] font-[800] uppercase tracking-wider text-ink-soft">
                        {slot}
                      </span>
                      <span className="text-[13px] font-medium leading-snug">{day[slot].name}</span>
                      <div className="mt-2.5">
                        <Button
                          type="button"
                          onClick={() => setSwapTarget({ day, slot })}
                          className="min-h-0 rounded-full px-3 py-0.5 text-[11px]"
                        >
                          Swap
                          <span className="sr-only">
                            {" "}
                            {slot} on {day.day}
                          </span>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-[11px] text-ink-soft">
                  <span>{dailyNetCarbs(day)}g net carbs</span>
                  <span>{dailyCalories(day)} kcal</span>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <SwapDialog
        day={swapTarget?.day ?? null}
        slot={swapTarget?.slot ?? "breakfast"}
        dietType={dietType}
        onClose={() => setSwapTarget(null)}
        onApply={(recipe) => {
          if (swapTarget) onSwap(swapTarget.day.id, swapTarget.slot, recipe);
          setSwapTarget(null);
        }}
      />
    </>
  );
}

function GroceriesTab({ plan }: { plan: MealPlan }) {
  const [checked, setChecked] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  return (
    <div className="grid gap-[18px]">
      <Card className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base">Grocery checklist</h2>
          <p className="mt-0.5 text-xs text-ink-soft">Built from the meals in this week's plan.</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge>
            {checked.length} of {plan.groceries.length} checked
          </Badge>
          <Button
            variant="secondary"
            onClick={() => {
              navigator.clipboard.writeText(
                plan.groceries.map((item) => `[ ] ${item.name}`).join("\n"),
              );
              setCopied(true);
              setTimeout(() => setCopied(false), 2500);
            }}
            className="min-h-0 px-3 py-2 text-xs"
          >
            {copied ? <Check aria-hidden="true" className="size-3.5 text-leaf" /> : null}
            {copied ? "Copied" : "Copy list"}
            {copied ? null : <Copy aria-hidden="true" className="size-3.5" />}
          </Button>
        </div>
      </Card>

      <Card>
        <ul className="grid gap-1 sm:grid-cols-2">
          {plan.groceries.map((item) => {
            const isChecked = checked.includes(item.id);
            return (
              <li key={item.id}>
                <label
                  className={cn(
                    "flex cursor-pointer select-none items-center justify-between gap-3 rounded-lg p-2 text-[13px] transition-colors hover:bg-surface-strong",
                    isChecked && "text-ink-soft line-through",
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() =>
                        setChecked((current) =>
                          isChecked
                            ? current.filter((id) => id !== item.id)
                            : [...current, item.id],
                        )
                      }
                      className="size-4 accent-leaf"
                    />
                    {item.name}
                  </span>
                  <span className="text-[11px] text-ink-soft">
                    {item.usedIn} meal{item.usedIn === 1 ? "" : "s"}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}

function MealsWorkspace({
  plan,
  readOnly,
  onNewPlan,
}: {
  plan: MealPlan;
  readOnly: boolean;
  onNewPlan: () => void;
}) {
  const [days, setDays] = useState(plan.days);
  const [tab, setTab] = useState<"week" | "groceries">("week");
  const [confirmNewPlan, setConfirmNewPlan] = useState(false);

  function applySwap(dayId: string, slot: "breakfast" | "dinner", recipe: PlanRecipe) {
    setDays((current) =>
      current.map((day) =>
        day.id === dayId
          ? {
              ...day,
              [slot]: {
                recipeId: recipe.id,
                name: recipe.name,
                category: recipe.category,
                calories: recipe.calories,
                carbs: recipe.carbs,
                protein: recipe.protein,
                fat: recipe.fat,
              },
            }
          : day,
      ),
    );
  }

  return (
    <div className="grid gap-6">
      <header className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
        <PageIntro
          description={`Built from your report markers and your ${GOAL_LABELS[plan.goal]} goal.`}
        />
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button variant="quiet" onClick={() => setDays(plan.days)}>
            <RotateCcw aria-hidden="true" className="size-4" />
            Reset week
          </Button>
          <Button variant="secondary" onClick={() => setConfirmNewPlan(true)} disabled={readOnly}>
            <FileText aria-hidden="true" className="size-4" />
            New plan
          </Button>
          <Button onClick={() => window.print()}>
            <Printer aria-hidden="true" className="size-4" />
            Print week
          </Button>
        </div>
      </header>

      <PlanSnapshot plan={plan} />
      <PlanTargets plan={plan} />

      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl">Your 7-day keto menu</h2>
          <p className="text-sm text-ink-soft">
            Curated for {GOAL_LABELS[plan.goal]} from your report markers.
          </p>
        </div>
        <div className="flex gap-2">
          <Badge>{DIET_LABELS[plan.dietType]}</Badge>
          <Badge>Under {plan.targets.netCarbsRange[1]}g carbs</Badge>
        </div>
      </div>

      <nav className="flex items-center gap-7 border-b border-line">
        {(["week", "groceries"] as const).map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setTab(name)}
            aria-current={tab === name ? "page" : undefined}
            className={cn(
              "cursor-pointer pb-3 text-sm font-bold capitalize transition-colors",
              tab === name
                ? "relative text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-[2.5px] after:rounded-full after:bg-leaf"
                : "text-ink-soft hover:text-ink",
            )}
          >
            {name}
          </button>
        ))}
      </nav>

      <Card flat className="flex flex-wrap items-center justify-between gap-4 py-4 text-[13px]">
        <span className="text-ink-soft">
          Generated{" "}
          {new Date(plan.generatedAt).toLocaleDateString(undefined, {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}{" "}
          · {plan.profile.heightCm} cm, {plan.profile.weightKg} kg, age {plan.profile.age}
        </span>
        <span className="font-bold text-leaf">Report not stored</span>
      </Card>

      {tab === "week" ? (
        <WeekTab
          days={days}
          dates={weekDates(plan.generatedAt)}
          dietType={plan.dietType}
          onSwap={applySwap}
        />
      ) : (
        <GroceriesTab plan={plan} />
      )}

      <Dialog open={confirmNewPlan} onOpenChange={setConfirmNewPlan}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Replace your current week?</DialogTitle>
            <DialogDescription>
              Generating a new plan discards this week, including any swaps you made. You will need
              to add your blood report again, because we do not keep the file.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="quiet">Keep current week</Button>} />
            <Button
              onClick={() => {
                setConfirmNewPlan(false);
                onNewPlan();
              }}
            >
              Start new plan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ConnectedMeals() {
  const { plan, isLoading, error, isGenerating, generate, clear } = useMealPlan();
  const [rebuilding, setRebuilding] = useState(false);

  if (isLoading) return <p className="py-10 text-center text-ink-soft">Loading your plan…</p>;

  if (plan && !rebuilding)
    return (
      <MealsWorkspace
        key={plan.generatedAt}
        plan={plan}
        readOnly={false}
        onNewPlan={() => setRebuilding(true)}
      />
    );

  async function submit(intake: PlanIntake) {
    if (rebuilding) await clear();
    await generate(intake);
    setRebuilding(false);
  }

  return (
    <div className="grid gap-6">
      <PageIntro description="Add a recent blood report and a few body details. We read the markers and build the week from both." />
      <MealPlanForm
        defaults={plan && rebuilding ? formDefaults(plan) : undefined}
        busy={isGenerating}
        error={error}
        onSubmit={submit}
      />
    </div>
  );
}

function DemoMeals() {
  return (
    <div className="grid gap-6">
      <Card flat className="py-4 text-[13px] text-ink-soft">
        Sample plan. Connect Convex to generate a week from your own blood report.
      </Card>
      <MealsWorkspace plan={demoMealPlan()} readOnly onNewPlan={() => {}} />
    </div>
  );
}

export default function MealsPage() {
  return convexConfigured ? <ConnectedMeals /> : <DemoMeals />;
}
