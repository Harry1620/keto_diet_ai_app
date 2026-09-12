"use client";

import { ArrowRightLeft, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type KetoRecipeOption, ketoRecipeCatalog } from "@/lib/demo-data";

export interface SwapModalState {
  isOpen: boolean;
  dayId: string;
  slot: "breakfast" | "dinner";
  currentMealName: string;
}

export function MealSwapModal({
  swapModal,
  closeSwapModal,
  handleApplySwap,
}: {
  swapModal: SwapModalState;
  closeSwapModal: () => void;
  handleApplySwap: (recipe: KetoRecipeOption) => void;
}) {
  return (
    <>
      {swapModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-surface rounded-3xl border border-line shadow-2xl max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
            <header className="p-5 border-b border-line flex items-center justify-between bg-surface-strong/40">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-leaf">
                  Swap {swapModal.slot}
                </span>
                <h3 className="text-lg font-bold text-ink mt-0.5">Choose a keto alternative</h3>
              </div>
              <button
                type="button"
                onClick={closeSwapModal}
                className="size-8 rounded-full hover:bg-surface-strong flex items-center justify-center text-ink-soft hover:text-ink cursor-pointer transition-colors"
              >
                <X className="size-4" />
              </button>
            </header>

            <div className="p-5 overflow-y-auto space-y-3">
              <p className="text-xs text-ink-soft">
                Select an alternative keto meal that matches your daily carb and macro profile:
              </p>

              <div className="space-y-2 pt-1">
                {ketoRecipeCatalog
                  .filter(
                    (recipe) =>
                      recipe.slot === swapModal.slot ||
                      recipe.slot === "both" ||
                      swapModal.slot === "breakfast",
                  )
                  .map((recipe) => (
                    <div
                      key={recipe.id}
                      className="relative p-3.5 rounded-2xl border border-line hover:border-leaf hover:bg-leaf-soft/60 transition-all cursor-pointer flex items-center justify-between group"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-ink group-hover:text-leaf-deep">
                            {recipe.name}
                          </h4>
                          <span className="text-[10px] font-bold text-leaf bg-leaf-soft/80 px-2 py-0.5 rounded-full">
                            {recipe.category}
                          </span>
                        </div>
                        <p className="text-xs text-ink-soft">{recipe.description}</p>
                        <div className="flex items-center gap-3 text-[11px] text-ink-soft pt-1">
                          <span>{recipe.carbs}g carbs</span>
                          <span>•</span>
                          <span>{recipe.protein}g protein</span>
                          <span>•</span>
                          <span>{recipe.calories} kcal</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleApplySwap(recipe)}
                        aria-label={`Swap to ${recipe.name}`}
                        className="shrink-0 size-8 rounded-full bg-surface-strong group-hover:bg-leaf group-hover:text-white dark:group-hover:text-paper flex items-center justify-center text-ink-soft transition-colors after:absolute after:inset-0 after:rounded-2xl"
                      >
                        <ArrowRightLeft className="size-3.5" />
                      </button>
                    </div>
                  ))}
              </div>
            </div>

            <footer className="p-4 border-t border-line bg-surface-strong/30 flex justify-end gap-2">
              <Button
                variant="quiet"
                size="default"
                onClick={closeSwapModal}
                className="text-xs font-semibold rounded-xl px-4 py-2 cursor-pointer"
              >
                Cancel
              </Button>
            </footer>
          </div>
        </div>
      )}
    </>
  );
}
