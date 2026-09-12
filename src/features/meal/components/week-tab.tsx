"use client";

import { RotateCcw, Sparkles } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { WeeklyMealDay } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

const getTodayDayId = (): string => {
  const dayMap = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const currentDayIndex = new Date().getDay();
  return dayMap[currentDayIndex] || "mon";
};

interface WeekTabProps {
  schedule: WeeklyMealDay[];
  onReset: () => void;
  openSwapModal: (dayId: string, slot: "breakfast" | "dinner", currentMealName: string) => void;
}
export function WeekTab({ schedule, onReset, openSwapModal }: WeekTabProps) {
  const [selectedDayId, setSelectedDayId] = useState<string>(getTodayDayId);
  const todayDayId = getTodayDayId();
  return (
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
                        className="inline-flex items-center bg-leaf hover:bg-leaf/90 text-white dark:text-paper text-[11px] font-bold px-3 py-0.5 rounded-full shadow-xs cursor-pointer transition-all active:scale-95"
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
                <Sparkles className="size-4 text-leaf" />
                Designed for substitution
              </CardTitle>
              <CardDescription className="text-sm text-ink-soft mt-1">
                Swap ingredients without breaking the nutritional intent. Each keto meal is crafted
                to keep net carbs under 10g per serving while maintaining optimal healthy fats and
                clean protein.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="quiet"
                onClick={onReset}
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
  );
}
