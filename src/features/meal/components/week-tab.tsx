"use client";

import { dailyCalories, dailyNetCarbs, type PlannedDay } from "@convex/meals/lib/week";
import { useState } from "react";
import { cn } from "@/lib/utils";

const getTodayDayId = (): string => {
  const dayMap = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  return dayMap[new Date().getDay()] || "mon";
};

interface WeekTabProps {
  days: PlannedDay[];
  dates: string[];
  openSwapModal: (dayId: string, slot: "breakfast" | "dinner", currentMealName: string) => void;
}

export function WeekTab({ days, dates, openSwapModal }: WeekTabProps) {
  const [selectedDayId, setSelectedDayId] = useState<string>(getTodayDayId);
  const todayDayId = getTodayDayId();

  return (
    <div className="w-full overflow-x-auto pb-4 pt-1">
      <div className="grid grid-cols-[repeat(7,minmax(140px,1fr))] gap-3 min-w-[980px] lg:min-w-0">
        {days.map((day, index) => {
          const isSelected = selectedDayId === day.id;
          const isToday = day.id === todayDayId;

          return (
            <article
              key={day.id}
              className={cn(
                "group rounded-2xl border transition-all duration-200 flex flex-col justify-between min-h-[310px] p-4",
                isSelected
                  ? "bg-leaf-soft border-leaf/40 shadow-sm ring-1 ring-leaf/20"
                  : "bg-surface border-line hover:bg-leaf-soft/60 hover:border-leaf/40 shadow-xs",
              )}
            >
              <div>
                <header
                  className={cn(
                    "pb-3 border-b transition-colors",
                    isSelected ? "border-leaf/20" : "border-line group-hover:border-leaf/20",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-copy-sm font-bold text-ink leading-tight">
                      <button
                        type="button"
                        onClick={() => setSelectedDayId(day.id)}
                        aria-pressed={isSelected}
                        className="cursor-pointer text-left"
                      >
                        {day.day} - {dates[index]}
                      </button>
                    </h2>
                    {isToday && (
                      <span className="text-[10px] font-bold text-leaf-deep bg-leaf-soft px-1.5 py-0.5 rounded-full">
                        Today
                      </span>
                    )}
                  </div>
                </header>

                {(["breakfast", "dinner"] as const).map((slot) => (
                  <div key={slot} className={slot === "breakfast" ? "mt-4" : "mt-5"}>
                    <span className="block text-[10.5px] font-[800] uppercase tracking-wider text-ink-soft mb-1.5">
                      {slot}
                    </span>
                    <div className="min-h-[28px] flex items-start">
                      <span className="text-detail font-medium text-ink leading-snug">
                        {day[slot].name}
                      </span>
                    </div>
                    <div className="mt-2.5">
                      <button
                        type="button"
                        onClick={() => openSwapModal(day.id, slot, day[slot].name)}
                        className="inline-flex items-center bg-leaf hover:bg-leaf/90 text-white dark:text-paper text-caption font-bold px-3 py-0.5 rounded-full shadow-xs cursor-pointer transition-all active:scale-95"
                      >
                        Swap
                        <span className="sr-only">
                          {" "}
                          {slot} on {day.day}
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div
                className={cn(
                  "mt-4 pt-3 border-t text-caption text-ink-soft flex items-center justify-between transition-colors",
                  isSelected ? "border-leaf/20" : "border-line/60 group-hover:border-leaf/20",
                )}
              >
                <span>{dailyNetCarbs(day)}g net carbs</span>
                <span>{dailyCalories(day)} kcal</span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
