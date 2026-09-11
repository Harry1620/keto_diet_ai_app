"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { initialGroceryList } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

export function GroceriesTab() {
  const [groceryItems, setGroceryItems] = useState(
    initialGroceryList.map((cat) => ({
      ...cat,
      items: cat.items.map((item) => ({ ...item, checked: false })),
    })),
  );
  const [copiedGroceries, setCopiedGroceries] = useState(false);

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

  return (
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
  );
}
