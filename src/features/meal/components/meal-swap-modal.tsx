"use client";

import { type PlanRecipe, planRecipes } from "@convex/meals/lib/recipes";
import { type DietType, isRecipeAllowed } from "@convex/meals/lib/week";
import { ArrowRightLeft } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface SwapModalState {
  isOpen: boolean;
  dayId: string;
  slot: "breakfast" | "dinner";
  currentMealName: string;
}

export function MealSwapModal({
  swapModal,
  dietType,
  closeSwapModal,
  handleApplySwap,
}: {
  swapModal: SwapModalState;
  dietType: DietType;
  closeSwapModal: () => void;
  handleApplySwap: (recipe: PlanRecipe) => void;
}) {
  const options = planRecipes.filter(
    (recipe) => recipe.slot === swapModal.slot && isRecipeAllowed(recipe, dietType),
  );

  return (
    <Dialog open={swapModal.isOpen} onOpenChange={(open) => !open && closeSwapModal()}>
      <DialogContent>
        <DialogHeader>
          <span className="text-caption font-bold uppercase tracking-wider text-leaf">
            Swap {swapModal.slot}
          </span>
          <DialogTitle>Choose a keto alternative</DialogTitle>
          <DialogDescription>
            Alternatives that match your diet and stay inside your daily carb ceiling.
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-2">
          {options.map((recipe) => (
            <li key={recipe.id}>
              <button
                type="button"
                onClick={() => handleApplySwap(recipe)}
                className="w-full p-3.5 rounded-2xl border border-line hover:border-leaf hover:bg-leaf-soft/60 transition-all cursor-pointer flex items-center justify-between gap-4 text-left group"
              >
                <span className="space-y-1">
                  <span className="flex items-center gap-2">
                    <strong className="text-sm text-ink group-hover:text-leaf-deep">
                      {recipe.name}
                    </strong>
                    <span className="text-[10px] font-bold text-leaf bg-leaf-soft/80 px-2 py-0.5 rounded-full">
                      {recipe.category}
                    </span>
                  </span>
                  <span className="flex items-center gap-3 text-caption text-ink-soft">
                    <span>{recipe.carbs}g carbs</span>
                    <span>•</span>
                    <span>{recipe.protein}g protein</span>
                    <span>•</span>
                    <span>{recipe.calories} kcal</span>
                  </span>
                </span>
                <ArrowRightLeft
                  aria-hidden="true"
                  className="shrink-0 size-4 text-ink-soft group-hover:text-leaf-deep"
                />
              </button>
            </li>
          ))}
        </ul>

        <DialogClose
          render={
            <button
              type="button"
              className="justify-self-end text-xs font-semibold text-ink-soft hover:text-ink cursor-pointer"
            />
          }
        >
          Cancel
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
