"use client";

import { Printer } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GroceriesTab } from "@/features/meal/components/groceries-tab";
import { MealIdeasTab } from "@/features/meal/components/meal-ideas-tab";
import { MealSwapModal, type SwapModalState } from "@/features/meal/components/meal-swap-modal";
import { WeekTab } from "@/features/meal/components/week-tab";
import { initialWeeklySchedule, type KetoRecipeOption, type WeeklyMealDay } from "@/lib/demo-data";

export default function MealsPage() {
  const [schedule, setSchedule] = useState<WeeklyMealDay[]>(initialWeeklySchedule);
  const [swapModal, setSwapModal] = useState<SwapModalState>({
    isOpen: false,
    dayId: "",
    slot: "breakfast",
    currentMealName: "",
  });

  const handlePrint = () => window.print();
  const openSwapModal = (dayId: string, slot: "breakfast" | "dinner", currentMealName: string) => {
    setSwapModal({
      isOpen: true,
      dayId,
      slot,
      currentMealName,
    });
  };

  const closeSwapModal = () => {
    setSwapModal((prev) => ({ ...prev, isOpen: false }));
  };

  const applyRecipe = (recipe: KetoRecipeOption, dayId: string, slot: "breakfast" | "dinner") => {
    setSchedule((prev) =>
      prev.map((day) => {
        if (day.id === dayId) {
          if (slot === "breakfast") {
            return {
              ...day,
              breakfast: {
                ...day.breakfast,
                name: recipe.name,
                calories: recipe.calories,
                carbs: recipe.carbs,
                protein: recipe.protein,
                fat: recipe.fat,
                isHighlighted: true,
              },
            };
          } else {
            return {
              ...day,
              dinner: {
                ...day.dinner,
                name: recipe.name,
                calories: recipe.calories,
                carbs: recipe.carbs,
                protein: recipe.protein,
                fat: recipe.fat,
                isHighlighted: true,
              },
            };
          }
        }
        return day;
      }),
    );
    closeSwapModal();
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-3xl font-[750] tracking-[-0.035em] text-ink sm:text-4xl md:text-5xl font-display leading-[1.08]">
            <span className="font-serif italic font-normal text-leaf-deep mr-2">A week</span>
            you can actually follow.
          </h1>
          <p className="mt-2 text-sm sm:text-base text-ink-soft max-w-[64ch]">
            Flexible meal ideas built around your preferences and current goals.
          </p>
        </div>
        <div className="shrink-0">
          <Button
            type="button"
            onClick={handlePrint}
            className="bg-leaf hover:bg-leaf/90 text-white dark:text-paper font-semibold rounded-xl px-4 py-2.5 shadow-sm inline-flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
          >
            <Printer className="size-4" />
            <span>Print week</span>
          </Button>
        </div>
      </header>

      <Tabs defaultValue="week" className="gap-6">
        <TabsList
          variant="line"
          aria-label="Meal planning"
          className="w-full justify-start gap-7 rounded-none border-b border-line p-0 pt-2 group-data-[orientation=horizontal]/tabs:h-auto"
        >
          <TabsTrigger value="week">Week</TabsTrigger>
          <TabsTrigger value="ideas">Meal ideas</TabsTrigger>
          <TabsTrigger value="groceries">Groceries</TabsTrigger>
        </TabsList>
        <TabsContent value="week" keepMounted>
          <WeekTab
            schedule={schedule}
            onReset={() => setSchedule(initialWeeklySchedule)}
            openSwapModal={openSwapModal}
          />
        </TabsContent>
        <TabsContent value="ideas" keepMounted>
          <MealIdeasTab
            onUseRecipe={(recipe) =>
              applyRecipe(recipe, "mon", recipe.slot === "breakfast" ? "breakfast" : "dinner")
            }
          />
        </TabsContent>
        <TabsContent value="groceries" keepMounted>
          <GroceriesTab />
        </TabsContent>
      </Tabs>
      <MealSwapModal
        swapModal={swapModal}
        closeSwapModal={closeSwapModal}
        handleApplySwap={(recipe) => applyRecipe(recipe, swapModal.dayId, swapModal.slot)}
      />
    </div>
  );
}
