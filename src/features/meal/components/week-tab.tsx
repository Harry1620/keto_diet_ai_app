"use client";

import { dailyCalories, dailyNetCarbs, type PlannedDay } from "@convex/meals/lib/week";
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
  const todayDayId = getTodayDayId();

  return (
    <div className="w-full overflow-x-auto border-y border-line">
      <table className="w-full min-w-[720px] table-fixed text-left text-sm">
        <caption className="sr-only">Seven-day keto meal plan</caption>
        <thead>
          <tr className="border-b border-line text-xs text-ink-soft">
            <th scope="col" className="w-32 px-3 py-3 font-semibold">
              Day
            </th>
            <th scope="col" className="px-3 py-3 font-semibold">
              Breakfast
            </th>
            <th scope="col" className="px-3 py-3 font-semibold">
              Dinner
            </th>
            <th scope="col" className="w-36 px-3 py-3 text-right font-semibold">
              Daily total
            </th>
          </tr>
        </thead>
        <tbody>
          {days.map((day, index) => {
            const isToday = day.id === todayDayId;

            return (
              <tr
                key={day.id}
                className={cn("border-b border-line last:border-b-0", isToday && "bg-leaf-soft/50")}
              >
                <th scope="row" className="px-3 py-4 align-top">
                  <span className="block font-semibold text-ink">{day.day}</span>
                  <span className="mt-0.5 block text-xs font-normal text-ink-soft">
                    {dates[index]}
                    {isToday ? " · Today" : ""}
                  </span>
                </th>
                {(["breakfast", "dinner"] as const).map((slot) => (
                  <td key={slot} className="px-3 py-4 align-top">
                    <span className="block leading-snug text-ink">{day[slot].name}</span>
                    <button
                      type="button"
                      onClick={() => openSwapModal(day.id, slot, day[slot].name)}
                      className="mt-2 text-xs font-semibold text-leaf-deep underline decoration-line-strong underline-offset-4 transition-colors hover:text-leaf focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf focus-visible:ring-offset-2"
                    >
                      Swap
                      <span className="sr-only">
                        {" "}
                        {slot} on {day.day}
                      </span>
                    </button>
                  </td>
                ))}
                <td className="px-3 py-4 text-right align-top text-xs tabular-nums text-ink-soft">
                  <span className="block">{dailyNetCarbs(day)}g net carbs</span>
                  <span className="mt-1 block">{dailyCalories(day)} kcal</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
