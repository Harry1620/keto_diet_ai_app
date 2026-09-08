import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeading } from "@/components/ui/page-heading";
import { weeklyMeals } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

export default function MealsPage() {
  return (
    <>
      <PageHeading
        title="A week you can actually follow."
        description="Flexible meal ideas built around your preferences and current goals."
        actions={
          <Button variant="secondary" type="button">
            Print week
          </Button>
        }
      />
      <nav className="mb-6 flex gap-2 overflow-x-auto">
        <a
          className="shrink-0 rounded-sm bg-surface-strong px-3 py-2 text-[13px] font-bold text-ink"
          href="#week"
        >
          Week
        </a>
        <a
          className="shrink-0 rounded-sm px-3 py-2 text-[13px] font-bold text-ink-soft hover:bg-surface-strong hover:text-ink"
          href="#ideas"
        >
          Meal ideas
        </a>
        <a
          className="shrink-0 rounded-sm px-3 py-2 text-[13px] font-bold text-ink-soft hover:bg-surface-strong hover:text-ink"
          href="#groceries"
        >
          Groceries
        </a>
      </nav>
      {/* The week is a horizontal strip; it scrolls rather than compressing into a narrow column. */}
      <section
        className="grid grid-cols-[repeat(7,170px)] overflow-x-auto border-y border-line-strong sm:grid-cols-[repeat(4,minmax(150px,1fr))] lg:grid-cols-[1.4fr_repeat(6,1fr)] lg:overflow-hidden"
        id="week"
      >
        {weeklyMeals.map(([day, date, breakfast, dinner], index) => (
          <article
            className={cn(
              "min-h-[230px] border-r border-line px-3.5 py-[18px] last:border-r-0",
              index === 2 && "bg-leaf-soft",
            )}
            key={day}
          >
            <strong className="block text-[13px]">{day}</strong>
            <time className="text-[11px] text-ink-soft">{date}</time>
            <div className="mt-7">
              <span className="block text-[10px] font-[760] uppercase text-ink-soft">
                Breakfast
              </span>
              <p className="mt-1 text-xs">{breakfast}</p>
            </div>
            <div className="mt-7">
              <span className="block text-[10px] font-[760] uppercase text-ink-soft">Dinner</span>
              <p className="mt-1 text-xs">{dinner}</p>
            </div>
          </article>
        ))}
      </section>
      <Card flat>
        <CardHeader>
          <div>
            <CardTitle>Designed for substitution</CardTitle>
            <CardDescription>
              Swap ingredients without breaking the nutritional intent. Live recipe generation
              arrives with provider integration.
            </CardDescription>
          </div>
        </CardHeader>
      </Card>
    </>
  );
}
