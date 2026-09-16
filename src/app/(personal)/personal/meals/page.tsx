"use client";

import type { PlanRecipe } from "@convex/meals/lib/recipes";
import type { MealPlan } from "@convex/meals/lib/week";
import { useConvexAuth } from "convex/react";
import { FileText, Printer, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GroceriesTab } from "@/features/meal/components/groceries-tab";
import { MealPlanForm, type PlanFormDefaults } from "@/features/meal/components/meal-plan-form";
import { MealSwapModal, type SwapModalState } from "@/features/meal/components/meal-swap-modal";
import { PlanSnapshot, PlanTargets } from "@/features/meal/components/plan-snapshot";
import { WeekTab } from "@/features/meal/components/week-tab";
import { demoMealPlan } from "@/features/meal/demo-plan";
import { type PlanIntake, useMealPlan } from "@/features/meal/use-meal-plan";

// The Convex client is only mounted under Clerk, so both are needed for a real plan.
const accountsConfigured = Boolean(
  process.env.NEXT_PUBLIC_CONVEX_URL && process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
);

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

const CLOSED_SWAP: SwapModalState = {
  isOpen: false,
  dayId: "",
  slot: "breakfast",
  currentMealName: "",
};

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
      <h1 className="text-3xl font-[750] tracking-[-0.035em] text-ink sm:text-4xl md:text-5xl font-display leading-[1.08]">
        <span className="font-serif italic font-normal text-leaf-deep mr-2">A week</span>
        you can actually follow.
      </h1>
      <p className="mt-2 text-sm sm:text-base text-ink-soft max-w-[64ch]">{description}</p>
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
  const [swapModal, setSwapModal] = useState<SwapModalState>(CLOSED_SWAP);
  const [confirmNewPlan, setConfirmNewPlan] = useState(false);

  const applyRecipe = (recipe: PlanRecipe) => {
    setDays((current) =>
      current.map((day) =>
        day.id === swapModal.dayId
          ? {
              ...day,
              [swapModal.slot]: {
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
    setSwapModal(CLOSED_SWAP);
  };

  return (
    <div className="space-y-6">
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
        <div className="flex gap-2 text-xs font-bold text-leaf-deep">
          <span className="bg-leaf-soft px-3 py-1 rounded-full">{DIET_LABELS[plan.dietType]}</span>
          <span className="bg-leaf-soft px-3 py-1 rounded-full">
            Under {plan.targets.netCarbsRange[1]}g carbs
          </span>
        </div>
      </div>

      <Tabs defaultValue="week" className="gap-6">
        <TabsList
          variant="line"
          aria-label="Meal planning"
          className="w-full justify-start gap-7 rounded-none border-b border-line p-0 pt-2 group-data-[orientation=horizontal]/tabs:h-auto"
        >
          <TabsTrigger value="week">Week</TabsTrigger>
          <TabsTrigger value="groceries">Groceries</TabsTrigger>
        </TabsList>

        <Card flat className="flex flex-wrap items-center justify-between gap-4 py-4 text-detail">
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

        <TabsContent value="week" keepMounted>
          <WeekTab
            days={days}
            dates={weekDates(plan.generatedAt)}
            openSwapModal={(dayId, slot, currentMealName) =>
              setSwapModal({ isOpen: true, dayId, slot, currentMealName })
            }
          />
        </TabsContent>
        <TabsContent value="groceries" keepMounted>
          <GroceriesTab groceries={plan.groceries} />
        </TabsContent>
      </Tabs>

      <MealSwapModal
        swapModal={swapModal}
        dietType={plan.dietType}
        closeSwapModal={() => setSwapModal(CLOSED_SWAP)}
        handleApplySwap={applyRecipe}
      />

      <Dialog open={confirmNewPlan} onOpenChange={setConfirmNewPlan}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Replace your current week?</DialogTitle>
            <DialogDescription>
              Generating a new plan discards this week, including any swaps you made. You will need
              to add your blood report again, because we do not keep the file.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="quiet" onClick={() => setConfirmNewPlan(false)}>
              Keep current week
            </Button>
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
    <div className="space-y-6">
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
    <div className="space-y-6">
      <Card flat className="py-4 text-detail text-ink-soft">
        {accountsConfigured
          ? "Sample plan. Sign in to generate a week from your own blood report."
          : "Sample plan. Connect Convex to generate a week from your own blood report."}
      </Card>
      <MealsWorkspace plan={demoMealPlan()} readOnly onNewPlan={() => {}} />
    </div>
  );
}

// Signed-out visitors get the sample week; the plan queries require an account.
function AccountMeals() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  if (isLoading) return <p className="py-10 text-center text-ink-soft">Loading your plan…</p>;
  return isAuthenticated ? <ConnectedMeals /> : <DemoMeals />;
}

export default function MealsPage() {
  return accountsConfigured ? <AccountMeals /> : <DemoMeals />;
}
