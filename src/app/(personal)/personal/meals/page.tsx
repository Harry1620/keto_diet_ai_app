"use client";

import {
  ArrowRightLeft,
  Check,
  Clock,
  Copy,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  initialGroceryList,
  initialWeeklySchedule,
  type KetoRecipeOption,
  ketoRecipeCatalog,
  type WeeklyMealDay,
} from "@/lib/demo-data";
import { cn } from "@/lib/utils";

type ActiveTab = "week" | "ideas" | "groceries";

interface SwapModalState {
  isOpen: boolean;
  dayId: string;
  slot: "breakfast" | "dinner";
  currentMealName: string;
}

const getTodayDayId = (): string => {
  const dayMap = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const currentDayIndex = new Date().getDay();
  return dayMap[currentDayIndex] || "mon";
};

export default function MealsPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("week");
  const [schedule, setSchedule] = useState<WeeklyMealDay[]>(initialWeeklySchedule);
  const [selectedDayId, setSelectedDayId] = useState<string>(getTodayDayId);
  const [groceryItems, setGroceryItems] = useState(
    initialGroceryList.map((cat) => ({
      ...cat,
      items: cat.items.map((item) => ({ ...item, checked: false })),
    })),
  );
  const [copiedGroceries, setCopiedGroceries] = useState(false);
  const [recipeFilter, setRecipeFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Swap modal state
  const [swapModal, setSwapModal] = useState<SwapModalState>({
    isOpen: false,
    dayId: "",
    slot: "breakfast",
    currentMealName: "",
  });

  const todayDayId = getTodayDayId();

  const handlePrint = () => {
    window.print();
  };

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

  const handleApplySwap = (recipe: KetoRecipeOption) => {
    setSchedule((prev) =>
      prev.map((day) => {
        if (day.id === swapModal.dayId) {
          if (swapModal.slot === "breakfast") {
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

  const toggleGroceryItem = (catIndex: number, itemIndex: number) => {
    setGroceryItems((prev) => {
      const next = [...prev];
      const category = { ...next[catIndex] };
      const items = [...category.items];
      items[itemIndex] = {
        ...items[itemIndex],
        checked: !items[itemIndex].checked,
      };
      category.items = items;
      next[catIndex] = category;
      return next;
    });
  };

  const handleCopyGroceries = () => {
    const text = groceryItems
      .map(
        (cat) =>
          `=== ${cat.category} ===\n` +
          cat.items.map((i) => `[${i.checked ? "x" : " "}] ${i.name} (${i.amount})`).join("\n"),
      )
      .join("\n\n");
    navigator.clipboard.writeText(text);
    setCopiedGroceries(true);
    setTimeout(() => setCopiedGroceries(false), 2500);
  };

  const totalGroceryCount = groceryItems.reduce((acc, cat) => acc + cat.items.length, 0);
  const checkedGroceryCount = groceryItems.reduce(
    (acc, cat) => acc + cat.items.filter((i) => i.checked).length,
    0,
  );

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
      {/* Header Section matching reference image */}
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
            className="bg-rose hover:bg-rose/90 text-white dark:text-paper font-semibold rounded-xl px-4 py-2.5 shadow-sm inline-flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
          >
            <Printer className="size-4" />
            <span>Print week</span>
          </Button>
        </div>
      </header>

      {/* Tabs Navigation Bar */}
      <nav className="flex items-center gap-7 border-b border-line pt-2">
        <button
          type="button"
          onClick={() => setActiveTab("week")}
          className={cn(
            "pb-3 text-sm font-bold transition-all relative cursor-pointer",
            activeTab === "week"
              ? "text-ink after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2.5px] after:bg-rose after:rounded-full"
              : "text-ink-soft hover:text-ink font-semibold",
          )}
        >
          Week
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("ideas")}
          className={cn(
            "pb-3 text-sm font-bold transition-all relative cursor-pointer",
            activeTab === "ideas"
              ? "text-ink after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2.5px] after:bg-rose after:rounded-full"
              : "text-ink-soft hover:text-ink font-semibold",
          )}
        >
          Meal ideas
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("groceries")}
          className={cn(
            "pb-3 text-sm font-bold transition-all relative cursor-pointer",
            activeTab === "groceries"
              ? "text-ink after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2.5px] after:bg-rose after:rounded-full"
              : "text-ink-soft hover:text-ink font-semibold",
          )}
        >
          Groceries
        </button>
      </nav>

      {/* Tab 1: Week View (Exact visual match to reference image) */}
      {activeTab === "week" && (
        <div className="space-y-6">
          <div className="w-full overflow-x-auto pb-4 pt-1">
            <div className="grid grid-cols-[repeat(7,minmax(140px,1fr))] gap-3 min-w-[980px] lg:min-w-0">
              {schedule.map((day) => {
                const isSelected = selectedDayId === day.id;
                const isToday = day.id === todayDayId;

                return (
                  <article
                    key={day.id}
                    className={cn(
                      "group rounded-2xl border transition-all duration-200 flex flex-col justify-between min-h-[310px] p-4 cursor-pointer",
                      isSelected
                        ? "bg-leaf-soft border-leaf/40 shadow-sm ring-1 ring-leaf/20"
                        : "bg-surface border-line hover:bg-leaf-soft/60 hover:border-leaf/40 shadow-xs",
                    )}
                  >
                    {/* Day & Date Header */}
                    <div>
                      <header
                        className={cn(
                          "pb-3 border-b transition-colors",
                          isSelected ? "border-leaf/20" : "border-line group-hover:border-leaf/20",
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <h2 className="text-[15px] font-bold text-ink leading-tight">
                            <button
                              type="button"
                              onClick={() => setSelectedDayId(day.id)}
                              aria-pressed={isSelected}
                              className="cursor-pointer text-left"
                            >
                              {day.day} - {day.date}
                            </button>
                          </h2>
                          {isToday && (
                            <span className="text-[10px] font-bold text-leaf-deep bg-leaf-soft px-1.5 py-0.5 rounded-full">
                              Today
                            </span>
                          )}
                        </div>
                      </header>

                      {/* Breakfast Slot */}
                      <div className="mt-4">
                        <span className="block text-[10.5px] font-[800] uppercase tracking-wider text-ink-soft mb-1.5">
                          BREAKFAST
                        </span>

                        <div className="min-h-[28px] flex items-start">
                          {day.breakfast.isHighlighted ? (
                            <span className="bg-amber-soft/90 text-ink font-semibold px-1.5 py-0.5 rounded text-[13px] leading-snug">
                              {day.breakfast.name}
                            </span>
                          ) : (
                            <span className="text-[13px] font-medium text-ink leading-snug">
                              {day.breakfast.name}
                            </span>
                          )}
                        </div>

                        {/* Swap Button on all cards matching reference screenshot */}
                        <div className="mt-2.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openSwapModal(day.id, "breakfast", day.breakfast.name);
                            }}
                            className="inline-flex items-center bg-rose hover:bg-rose/90 text-white dark:text-paper text-[11px] font-bold px-3 py-0.5 rounded-full shadow-xs cursor-pointer transition-all active:scale-95"
                          >
                            <span>Swap</span>
                          </button>
                        </div>
                      </div>

                      {/* Dinner Slot */}
                      <div className="mt-5">
                        <span className="block text-[10.5px] font-[800] uppercase tracking-wider text-ink-soft mb-1.5">
                          DINNER
                        </span>

                        <div className="min-h-[28px] flex items-start">
                          {day.dinner.isHighlighted ? (
                            <span className="bg-amber-soft/90 text-ink font-semibold px-1.5 py-0.5 rounded text-[13px] leading-snug">
                              {day.dinner.name}
                            </span>
                          ) : (
                            <span className="text-[13px] font-medium text-ink leading-snug">
                              {day.dinner.name}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Day Macro Subtext */}
                    <div
                      className={cn(
                        "mt-4 pt-3 border-t text-[11px] text-ink-soft flex items-center justify-between transition-colors",
                        isSelected ? "border-leaf/20" : "border-line/60 group-hover:border-leaf/20",
                      )}
                    >
                      <span>{day.breakfast.carbs + day.dinner.carbs}g net carbs</span>
                      <span>{day.breakfast.calories + day.dinner.calories} kcal</span>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Designed for Substitution Card */}
          <Card className="border border-line bg-surface rounded-2xl p-5 sm:p-6 shadow-xs">
            <CardHeader className="p-0 mb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-lg font-bold text-ink flex items-center gap-2">
                    <Sparkles className="size-4 text-rose" />
                    Designed for substitution
                  </CardTitle>
                  <CardDescription className="text-sm text-ink-soft mt-1">
                    Swap ingredients without breaking the nutritional intent. Each keto meal is
                    crafted to keep net carbs under 10g per serving while maintaining optimal
                    healthy fats and clean protein.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="quiet"
                    onClick={() => setSchedule(initialWeeklySchedule)}
                    className="text-xs font-semibold rounded-lg px-3 py-2 border border-line cursor-pointer hover:bg-surface-strong inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="size-3.5" />
                    Reset week
                  </Button>
                </div>
              </div>
            </CardHeader>
          </Card>
        </div>
      )}

      {/* Tab 2: Meal Ideas Catalog */}
      {activeTab === "ideas" && (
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
                        ? "bg-rose text-white dark:text-paper shadow-xs"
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
                    <span className="text-[11px] font-bold uppercase tracking-wider text-rose">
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
                    onClick={() => {
                      openSwapModal(
                        "mon",
                        recipe.slot === "breakfast" ? "breakfast" : "dinner",
                        "",
                      );
                      handleApplySwap(recipe);
                    }}
                    className="bg-surface-strong hover:bg-rose hover:text-white dark:hover:text-paper text-ink font-bold text-xs px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                  >
                    Use in week
                  </button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Groceries List */}
      {activeTab === "groceries" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-surface p-4 rounded-2xl border border-line">
            <div>
              <h2 className="text-base font-bold text-ink">Smart Grocery Checklist</h2>
              <p className="text-xs text-ink-soft mt-0.5">
                Automatically generated from your 7-day keto meal plan.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-ink bg-leaf-soft text-leaf-deep px-3 py-1 rounded-full">
                {checkedGroceryCount} of {totalGroceryCount} items checked
              </span>
              <Button
                variant="secondary"
                size="default"
                onClick={handleCopyGroceries}
                className="text-xs font-semibold rounded-xl border border-line cursor-pointer inline-flex items-center gap-1.5"
              >
                {copiedGroceries ? (
                  <>
                    <Check className="size-3.5 text-leaf" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" /> Copy list
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {groceryItems.map((category, catIdx) => (
              <Card
                key={category.category}
                className="border border-line bg-surface rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between pb-2 border-b border-line">
                  <h3 className="text-sm font-bold text-ink">{category.category}</h3>
                  <span className="text-xs text-ink-soft">
                    {category.items.filter((i) => i.checked).length}/{category.items.length}
                  </span>
                </div>
                <ul className="space-y-2.5">
                  {category.items.map((item, itemIdx) => (
                    <li key={item.id}>
                      <label
                        className={cn(
                          "flex items-center justify-between p-2 rounded-xl transition-colors cursor-pointer text-xs select-none",
                          item.checked
                            ? "bg-surface-strong/60 text-ink-soft line-through"
                            : "hover:bg-surface-strong text-ink",
                        )}
                      >
                        <span className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={item.checked}
                            onChange={() => toggleGroceryItem(catIdx, itemIdx)}
                            className="size-4 accent-leaf"
                          />
                          <span className="font-medium">{item.name}</span>
                        </span>
                        <span className="text-ink-soft font-mono text-[11px]">{item.amount}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Swap Modal */}
      {swapModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-surface rounded-3xl border border-line shadow-2xl max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
            <header className="p-5 border-b border-line flex items-center justify-between bg-surface-strong/40">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-rose">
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
                          <span className="text-[10px] font-bold text-rose bg-rose-soft/80 px-2 py-0.5 rounded-full">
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
    </div>
  );
}
