"use client";

import type { GroceryItem } from "@convex/meals/lib/week";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function GroceriesTab({ groceries }: { groceries: GroceryItem[] }) {
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const text = groceries
      .map((item) => `[${checkedIds.includes(item.id) ? "x" : " "}] ${item.name}`)
      .join("\n");
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-surface p-4 rounded-2xl border border-line">
        <div>
          <h2 className="text-base font-bold text-ink">Grocery checklist</h2>
          <p className="text-xs text-ink-soft mt-0.5">Built from the meals in this week's plan.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold bg-leaf-soft text-leaf-deep px-3 py-1 rounded-full">
            {checkedIds.length} of {groceries.length} items checked
          </span>
          <Button
            variant="secondary"
            onClick={handleCopy}
            className="text-xs font-semibold rounded-xl border border-line cursor-pointer inline-flex items-center gap-1.5"
          >
            {copied ? (
              <>
                <Check aria-hidden="true" className="size-3.5 text-leaf" /> Copied!
              </>
            ) : (
              <>
                <Copy aria-hidden="true" className="size-3.5" /> Copy list
              </>
            )}
          </Button>
        </div>
      </div>

      <Card className="border border-line bg-surface rounded-2xl p-5">
        <ul className="grid gap-1 sm:grid-cols-2">
          {groceries.map((item) => {
            const isChecked = checkedIds.includes(item.id);
            return (
              <li key={item.id}>
                <label
                  className={cn(
                    "flex items-center justify-between gap-3 p-2 rounded-xl transition-colors cursor-pointer text-xs select-none",
                    isChecked
                      ? "bg-surface-strong/60 text-ink-soft line-through"
                      : "hover:bg-surface-strong text-ink",
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() =>
                        setCheckedIds((current) =>
                          isChecked
                            ? current.filter((id) => id !== item.id)
                            : [...current, item.id],
                        )
                      }
                      className="size-4 accent-leaf"
                    />
                    <span className="font-medium">{item.name}</span>
                  </span>
                  <span className="text-ink-soft text-caption">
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
