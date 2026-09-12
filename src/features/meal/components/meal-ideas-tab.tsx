"use client";

import { Clock, Search } from "lucide-react";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { type KetoRecipeOption, ketoRecipeCatalog } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

export function MealIdeasTab({ onUseRecipe }: { onUseRecipe: (recipe: KetoRecipeOption) => void }) {
  const [recipeFilter, setRecipeFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const filteredRecipes = ketoRecipeCatalog.filter((recipe) => {
    const matchesFilter =
      recipeFilter === "all" ||
      (recipeFilter === "breakfast" && (recipe.slot === "breakfast" || recipe.slot === "both")) ||
      (recipeFilter === "dinner" && (recipe.slot === "dinner" || recipe.slot === "both")) ||
      recipe.category.toLowerCase().includes(recipeFilter.toLowerCase());

    const matchesSearch =
      recipe.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      recipe.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      recipe.ingredients.some((ing) => ing.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesFilter && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-ink-soft" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search keto meals, ingredients (e.g., paneer, avocado)..."
            className="w-full rounded-xl border border-line bg-surface pl-10 pr-4 py-2 text-sm text-ink placeholder:text-ink-soft focus:outline-none focus:ring-2 focus:ring-leaf/30"
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {["all", "breakfast", "dinner", "High Protein", "Plant-Based", "Quick Prep"].map(
            (tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRecipeFilter(tab)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-semibold capitalize whitespace-nowrap cursor-pointer transition-colors",
                  recipeFilter === tab
                    ? "bg-leaf text-white dark:text-paper shadow-xs"
                    : "bg-surface-strong text-ink-soft hover:text-ink hover:bg-surface",
                )}
              >
                {tab}
              </button>
            ),
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredRecipes.map((recipe) => (
          <Card
            key={recipe.id}
            className="border border-line bg-surface rounded-2xl p-5 hover:border-line-strong transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-leaf">
                  {recipe.category}
                </span>
                <span className="text-xs text-ink-soft inline-flex items-center gap-1">
                  <Clock className="size-3" /> {recipe.prepTime}
                </span>
              </div>
              <h3 className="text-base font-bold text-ink mb-1.5">{recipe.name}</h3>
              <p className="text-xs text-ink-soft leading-relaxed mb-4">{recipe.description}</p>

              <div className="flex flex-wrap gap-1.5 mb-4">
                {recipe.ingredients.slice(0, 4).map((ing) => (
                  <span
                    key={ing}
                    className="bg-surface-strong text-ink text-[11px] font-medium px-2 py-0.5 rounded-md"
                  >
                    {ing}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-line flex items-center justify-between">
              <div className="flex items-center gap-3 text-xs text-ink-soft">
                <span>
                  <strong className="text-ink font-bold">{recipe.carbs}g</strong> carbs
                </span>
                <span>
                  <strong className="text-ink font-bold">{recipe.protein}g</strong> protein
                </span>
                <span>
                  <strong className="text-ink font-bold">{recipe.calories}</strong> kcal
                </span>
              </div>
              <button
                type="button"
                onClick={() => onUseRecipe(recipe)}
                className="bg-surface-strong hover:bg-leaf hover:text-white dark:hover:text-paper text-ink font-bold text-xs px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
              >
                Use in week
              </button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
