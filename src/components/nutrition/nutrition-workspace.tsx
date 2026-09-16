"use client";

import { useUser } from "@clerk/nextjs";
import { api } from "@convex/_generated/api";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { ArrowLeft, ArrowRight, Check, ChevronRight, Printer, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  dateKey,
  dayAt,
  emptyWeek,
  groceryList,
  type Meal,
  mealIdeas,
  mealSchema,
  mealSlots,
  type NutritionWeek,
  nutritionWeekSchema,
  replaceMeal,
  sampleWeek,
  weekStart,
} from "@/features/nutrition/model";
import { cn } from "@/lib/utils";

type Save = (plan: NutritionWeek, revision: number) => Promise<number>;
const dayLabel = (date: Date) => date.toLocaleDateString("en-GB", { weekday: "long" });
const shortDate = (date: Date) =>
  date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export function NutritionWorkspace() {
  const [week, setWeek] = useState<string | null>(null);
  useEffect(() => setWeek(weekStart()), []);
  if (!week) return <p role="status">Loading your nutrition notebook…</p>;
  const props = { week, navigate: setWeek };
  if (process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.NEXT_PUBLIC_CONVEX_URL) {
    return <AccountWeek key={week} {...props} />;
  }
  if (process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) return <ScopedDemo key={week} {...props} />;
  return <DemoWeek key={week} {...props} scope="demo" />;
}

type WeekProps = { week: string; navigate: (week: string) => void };

// Signed-out visitors get the demo notebook; the saved week query requires an account.
function AccountWeek(props: WeekProps) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  if (isLoading) return <p role="status">Loading your saved week…</p>;
  return isAuthenticated ? <ConnectedWeek {...props} /> : <ScopedDemo {...props} />;
}

function ConnectedWeek(props: WeekProps) {
  const record = useQuery(api.nutrition.getWeek, { week: props.week });
  const save = useMutation(api.nutrition.saveWeek);
  if (record === undefined) return <p role="status">Loading your saved week…</p>;
  return (
    <Notebook
      {...props}
      initial={record?.plan ?? emptyWeek()}
      initialRevision={record?.revision ?? 0}
      storageLabel="Private to your account"
      save={(plan, revision) =>
        save({ week: props.week, contentJson: JSON.stringify(plan), revision })
      }
    />
  );
}

function ScopedDemo(props: WeekProps) {
  const { user, isLoaded } = useUser();
  if (!isLoaded) return <p role="status">Loading your profile…</p>;
  return <DemoWeek key={user?.id ?? "guest"} {...props} scope={user?.id ?? "guest"} />;
}

function DemoWeek({ scope, ...props }: WeekProps & { scope: string }) {
  const [initial, setInitial] = useState<NutritionWeek | null>(null);
  const [warning, setWarning] = useState("");
  const key = `nourish:nutrition:${scope}:${props.week}`;
  useEffect(() => {
    let plan = props.week === weekStart() ? sampleWeek() : emptyWeek();
    try {
      const stored = sessionStorage.getItem(key);
      if (stored) plan = nutritionWeekSchema.parse(JSON.parse(stored));
    } catch {
      setWarning(
        "The saved demo could not be opened. A fresh week is shown; saving will replace the unreadable copy.",
      );
    }
    setInitial(plan);
  }, [key, props.week]);
  if (!initial) return <p role="status">Opening your week…</p>;
  return (
    <Notebook
      {...props}
      initial={initial}
      initialRevision={0}
      warning={warning}
      storageLabel="Demo · saved in this browser tab only"
      demo
      save={async (plan, revision) => {
        sessionStorage.setItem(key, JSON.stringify(plan));
        return revision + 1;
      }}
    />
  );
}

function Notebook({
  week,
  navigate,
  initial,
  initialRevision,
  save,
  storageLabel,
  demo = false,
  warning = "",
}: WeekProps & {
  initial: NutritionWeek;
  initialRevision: number;
  save: Save;
  storageLabel: string;
  demo?: boolean;
  warning?: string;
}) {
  const [plan, setPlan] = useState(initial);
  const [revision, setRevision] = useState(initialRevision);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [section, setSection] = useState("plan");
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [editorDirty, setEditorDirty] = useState(false);
  const [pendingWeek, setPendingWeek] = useState<string | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const groceries = groceryList(plan);
  const planned = plan.days.flat().filter(Boolean).length;
  const first = dayAt(week, 0);
  const last = dayAt(week, 6);
  const noteDay = week === weekStart() ? (new Date().getDay() + 6) % 7 : 0;

  useEffect(() => {
    if (!dirty && !editorDirty) return;
    const prevent = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, [dirty, editorDirty]);

  useEffect(() => {
    if (selected) {
      editorRef.current?.scrollIntoView({ behavior: "instant", block: "nearest" });
      editorRef.current?.querySelector<HTMLInputElement>("input")?.focus();
    }
  }, [selected]);

  function update(next: NutritionWeek) {
    setPlan(next);
    setDirty(true);
    setStatus("");
    setError("");
  }

  async function savePlan() {
    setSaving(true);
    setError("");
    try {
      const validated = nutritionWeekSchema.parse(plan);
      setRevision(await save(validated, revision));
      setDirty(false);
      setStatus(demo ? "Week saved in this browser tab." : "Week saved to your account.");
      return true;
    } catch (cause) {
      const message =
        cause instanceof Error && cause.message.includes("another session")
          ? "This week changed in another session. Copy your changes, then reload before saving."
          : "Your week could not be saved. Your edits are still here. Try saving again.";
      setError(message);
      return false;
    } finally {
      setSaving(false);
    }
  }

  function moveWeek(next: string) {
    if (dirty || editorDirty) setPendingWeek(next);
    else navigate(next);
  }

  function closeEditor() {
    setSelected(null);
    setEditorDirty(false);
    requestAnimationFrame(() => openerRef.current?.focus());
  }

  return (
    <div data-nutrition>
      {/* THESIS: A weekly notebook makes meals, ingredients and personal observations editable together.
          OWN-WORLD: Existing Nourish green, Manrope, flat rules and shared controls.
          STORY: Read the week, revise a meal, gather ingredients, save observations.
          FIRST VIEWPORT: Title and save action; week controls above a seven-row meal table and notes rail.
          FORM: Reference-pinned textual planner extending the meals route; no concept roll required.
          FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance */}
      <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-heading sm:text-5xl">
            Your nutrition notebook.
          </h1>
          <p className="mt-3 max-w-xl text-ink-soft">
            A little structure for your week. Room for life to happen.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer size={16} aria-hidden="true" />
            Print week
          </Button>
          <Button
            onClick={() => void savePlan()}
            disabled={saving || !dirty || editorDirty}
            className="dark:text-paper"
          >
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </header>

      <div className="mb-7 flex flex-wrap items-center justify-between gap-3 border-y border-line py-3 text-xs text-ink-soft">
        <span>{storageLabel}</span>
        <span aria-live="polite">
          {editorDirty
            ? "Apply or cancel your meal edit before saving the week"
            : dirty
              ? "Unsaved changes"
              : status ||
                (demo
                  ? "Illustrative meal ideas · not a prescribed diet"
                  : "Your own plan · not a prescribed diet")}
        </span>
      </div>
      {warning && <p className="mb-4 text-sm text-ink-soft">{warning}</p>}
      {error && (
        <p role="alert" className="mb-4 text-sm text-danger">
          {error}
        </p>
      )}

      <nav
        aria-label="Nutrition sections"
        className="mb-7 flex gap-5 border-b border-line print:hidden"
      >
        {[
          ["plan", "Meal plan"],
          ["groceries", "Grocery list"],
          ["notes", "My notes"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-current={section === id ? "page" : undefined}
            onClick={() => setSection(id)}
            className={cn(
              "min-h-11 border-b-2 px-1 pb-3 text-sm font-semibold transition-colors",
              section === id
                ? "border-leaf text-leaf-deep"
                : "border-transparent text-ink-soft hover:text-ink",
            )}
          >
            {label}
          </button>
        ))}
      </nav>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-xl font-bold">
            {shortDate(first)} – {shortDate(last)}
          </h2>
          <span className="text-sm text-ink-soft">
            {first.getFullYear() === last.getFullYear()
              ? first.getFullYear()
              : `${first.getFullYear()} / ${last.getFullYear()}`}
          </span>
        </div>
        <div className="flex items-center gap-2 print:hidden">
          <Button
            variant="ghost"
            aria-label="Previous week"
            disabled={saving}
            onClick={() => moveWeek(dateKey(dayAt(week, -7)))}
          >
            <ArrowLeft size={16} />
          </Button>
          <Button
            variant="secondary"
            disabled={saving || week === weekStart()}
            onClick={() => moveWeek(weekStart())}
          >
            This week
          </Button>
          <Button
            variant="ghost"
            aria-label="Next week"
            disabled={saving}
            onClick={() => moveWeek(dateKey(dayAt(week, 7)))}
          >
            <ArrowRight size={16} />
          </Button>
        </div>
      </div>

      {pendingWeek && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-line-strong bg-surface p-5 print:hidden"
        >
          <h3 className="font-bold">Keep your changes before leaving?</h3>
          <p className="mt-1 text-sm text-ink-soft">
            {editorDirty
              ? "Apply or cancel the open meal edit first, then save this week."
              : "Save this week, or discard its unsaved changes."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              disabled={saving || editorDirty}
              onClick={async () => {
                if (await savePlan()) navigate(pendingWeek);
              }}
            >
              Save and continue
            </Button>
            <Button variant="secondary" disabled={saving} onClick={() => navigate(pendingWeek)}>
              Discard and continue
            </Button>
            <Button variant="ghost" onClick={() => setPendingWeek(null)}>
              Stay here
            </Button>
          </div>
        </div>
      )}

      <fieldset disabled={saving} className="min-w-0 border-0 p-0">
        <legend className="sr-only">Nutrition week</legend>
        <div
          className={cn(
            "grid items-start gap-9 xl:grid-cols-[minmax(0,1fr)_280px]",
            section !== "plan" && "hidden print:grid",
          )}
        >
          <section aria-label="Weekly meal plan" className="min-w-0">
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h3 className="text-lg font-semibold">The week, at a glance</h3>
              <span className="text-xs text-ink-soft">{planned} of 21 meals planned</span>
            </div>
            {planned === 0 && (
              <div className="mb-5 rounded-xl bg-surface-strong p-5">
                <h4 className="font-semibold">A fresh page for your week.</h4>
                <p className="mt-1 text-sm text-ink-soft">
                  Choose any meal below to start, or use an editable example week.
                </p>
                <Button
                  variant="secondary"
                  className="mt-4 print:hidden"
                  onClick={() => {
                    update(sampleWeek());
                    closeEditor();
                  }}
                >
                  Use example week
                </Button>
              </div>
            )}
            <p className="mb-3 text-xs text-ink-soft print:hidden">
              Select a meal to edit it or choose a different idea.{" "}
              <span className="sm:hidden">Swipe to see all meals.</span>
            </p>
            <section
              className="overflow-x-auto rounded-xl border border-line bg-surface print:overflow-visible"
              aria-label="Meal table, scroll horizontally on small screens"
            >
              <table className="w-full min-w-[650px] table-fixed text-left text-sm print:min-w-0">
                <caption className="sr-only">Weekly breakfast, lunch and dinner plan</caption>
                <thead className="bg-surface-strong text-xs text-ink-soft">
                  <tr>
                    <th scope="col" className="w-24 p-4">
                      Day
                    </th>
                    {mealSlots.map((slot) => (
                      <th scope="col" key={slot} className="p-4 font-semibold">
                        {slot}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {plan.days.map((meals, day) => {
                    const date = dayAt(week, day);
                    const today = dateKey(date) === dateKey(new Date());
                    return (
                      <tr
                        key={dateKey(date)}
                        className={cn(
                          "break-inside-avoid border-t border-line",
                          today && "bg-leaf-soft/40",
                        )}
                      >
                        <th scope="row" className="p-4 align-top font-semibold">
                          <span>{dayLabel(date).slice(0, 3)}</span>
                          <time
                            dateTime={dateKey(date)}
                            className="mt-1 block text-xs font-normal text-ink-soft"
                          >
                            {shortDate(date)}
                          </time>
                          {today && (
                            <span className="mt-2 block text-caption font-semibold text-leaf-deep">
                              Today
                            </span>
                          )}
                        </th>
                        {meals.map((meal, slot) => (
                          <td
                            key={mealSlots[slot]}
                            className="border-l border-line p-1.5 align-top"
                          >
                            <button
                              type="button"
                              disabled={selected !== null}
                              aria-label={`${meal ? "Edit" : "Add"} ${dayLabel(date)} ${mealSlots[slot].toLowerCase()}`}
                              onClick={(event) => {
                                openerRef.current = event.currentTarget;
                                setSelected([day, slot]);
                              }}
                              className={cn(
                                "min-h-20 w-full break-words rounded-lg p-2.5 text-left leading-relaxed transition-colors hover:bg-surface-strong disabled:cursor-default disabled:opacity-65",
                                !meal && "text-ink-soft",
                                selected?.[0] === day &&
                                  selected[1] === slot &&
                                  "bg-leaf-soft text-leaf-deep",
                              )}
                            >
                              {meal?.name ?? "Add a meal"}
                            </button>
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
            {selected && (
              <div ref={editorRef} className="mt-6 scroll-mt-24 print:hidden">
                <MealEditor
                  key={selected.join("-")}
                  meal={plan.days[selected[0]][selected[1]]}
                  title={`${dayLabel(dayAt(week, selected[0]))} ${mealSlots[selected[1]].toLowerCase()}`}
                  onDirty={() => setEditorDirty(true)}
                  onClose={closeEditor}
                  onApply={(meal) => {
                    update(replaceMeal(plan, selected[0], selected[1], meal));
                    closeEditor();
                  }}
                />
              </div>
            )}
          </section>

          <aside className="space-y-7">
            <section className="rounded-xl bg-surface-strong p-5">
              <h3 className="text-lg font-semibold">Nutrition, in words.</h3>
              <p className="mt-2 text-xs text-ink-soft">
                {dayLabel(dayAt(week, noteDay))}'s meal notes
              </p>
              <dl className="mt-4 space-y-4">
                {plan.days[noteDay].map((meal, slot) => (
                  <div key={mealSlots[slot]}>
                    <dt className="text-xs font-semibold">{mealSlots[slot]}</dt>
                    <dd className="mt-1 break-words text-sm leading-relaxed text-ink-soft">
                      {meal?.nutrition ||
                        (meal ? "No nutrition note yet." : "No meal planned yet.")}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 border-t border-line-strong pt-4 text-xs leading-relaxed text-ink-soft">
                Meal ideas describe ingredients, without portion sizes or calculated macros. Choose
                foods that fit your preferences and any guidance you follow.
              </p>
            </section>
            <section>
              <h3 className="text-lg font-semibold">A note for the week</h3>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-soft">
                {plan.notes ||
                  "Busy evenings, favourite swaps, or something you noticed. Keep it here for next time."}
              </p>
              <Button
                variant="ghost"
                className="mt-3 -ml-4 text-sm print:hidden"
                onClick={() => setSection("notes")}
              >
                {plan.notes ? "Edit your note" : "Write a note"}
                <ChevronRight size={15} />
              </Button>
            </section>
            <section className="border-t border-line pt-5">
              <h3 className="text-lg font-semibold">Ready for the shop</h3>
              <p className="mt-2 text-sm text-ink-soft">
                {groceries.length} ingredients across your planned meals.
              </p>
              <Button
                variant="ghost"
                className="mt-2 -ml-4 text-sm print:hidden"
                onClick={() => setSection("groceries")}
              >
                Open grocery list
                <ChevronRight size={15} />
              </Button>
            </section>
          </aside>
        </div>

        <section
          aria-label="Grocery list"
          className={cn(section !== "groceries" && "hidden", "print:mt-8 print:block")}
        >
          <h3 className="text-2xl font-semibold">One list. Fewer things to remember.</h3>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
            Built from this week’s meals. Check what you already have. Quantities depend on your
            portions and household.
          </p>
          <p className="mt-5 text-xs text-ink-soft" aria-live="polite">
            {groceries.filter((item) => plan.checked.includes(item.key)).length} of{" "}
            {groceries.length} ingredients checked
          </p>
          {groceries.length === 0 ? (
            <p className="mt-6 rounded-xl bg-surface-strong p-6">
              Add meals and their ingredients to build your grocery list.
            </p>
          ) : (
            <ul className="mt-3 grid gap-x-10 md:grid-cols-2">
              {groceries.map((item) => (
                <li key={item.key} className="border-b border-line">
                  <label className="flex min-h-14 cursor-pointer items-center gap-3 py-3">
                    <input
                      type="checkbox"
                      className="size-5 shrink-0 accent-leaf"
                      checked={plan.checked.includes(item.key)}
                      onChange={(event) =>
                        update({
                          ...plan,
                          checked: event.target.checked
                            ? [...plan.checked, item.key]
                            : plan.checked.filter((key) => key !== item.key),
                        })
                      }
                    />
                    <span
                      className={cn(
                        "min-w-0 flex-1 break-words text-sm",
                        plan.checked.includes(item.key) && "text-ink-soft line-through",
                      )}
                    >
                      {item.name}
                    </span>
                    <span className="shrink-0 text-xs text-ink-soft">
                      {item.meals} {item.meals === 1 ? "meal" : "meals"}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-label="My nutrition notes"
          className={cn("max-w-2xl", section !== "notes" && "hidden", "print:mt-8 print:block")}
        >
          <h3 className="text-2xl font-semibold">Make a little room for context.</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Record preferences, meal timing, or what made planning easier. These notes stay with
            this week.
          </p>
          <Label htmlFor="nutrition-notes" className="mb-2 mt-6 block">
            Your weekly note
          </Label>
          <Textarea
            id="nutrition-notes"
            className="placeholder:text-ink-soft print:hidden"
            rows={7}
            maxLength={2000}
            value={plan.notes}
            placeholder="For example: a quick dinner on Tuesday, and leftovers for Wednesday lunch."
            onChange={(event) => update({ ...plan, notes: event.target.value })}
          />
          <p className="hidden whitespace-pre-wrap break-words print:block">
            {plan.notes || "No notes for this week."}
          </p>
          <p className="mt-2 text-xs text-ink-soft print:hidden">
            {plan.notes.length}/2000 characters · Use Save changes to keep your note.
          </p>
        </section>
      </fieldset>
    </div>
  );
}

function MealEditor({
  meal,
  title,
  onApply,
  onClose,
  onDirty,
}: {
  meal: Meal | null;
  title: string;
  onApply: (meal: Meal | null) => void;
  onClose: () => void;
  onDirty: () => void;
}) {
  const [name, setName] = useState(meal?.name ?? "");
  const [ingredients, setIngredients] = useState(meal?.ingredients.join("\n") ?? "");
  const [nutrition, setNutrition] = useState(meal?.nutrition ?? "");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const ideas = mealIdeas.filter((idea) =>
    `${idea.name} ${idea.ingredients.join(" ")}`.toLowerCase().includes(search.toLowerCase()),
  );
  function choose(idea: Meal) {
    setName(idea.name);
    setIngredients(idea.ingredients.join("\n"));
    setNutrition(idea.nutrition);
    setError("");
    onDirty();
  }
  return (
    <section
      aria-label={`Edit ${title}`}
      className="rounded-xl border border-line-strong bg-surface p-5 sm:p-6"
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        <h3 className="text-xl font-semibold capitalize">{title}</h3>
        <Button variant="ghost" aria-label="Cancel meal edit" onClick={onClose}>
          <X size={18} />
        </Button>
      </div>
      <div className="grid gap-8 lg:grid-cols-2">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const parsed = mealSchema.safeParse({
              name,
              ingredients: ingredients
                .split("\n")
                .map((line) => line.trim())
                .filter(Boolean),
              nutrition,
            });
            if (!parsed.success) {
              setError(parsed.error.issues[0].message);
              return;
            }
            onApply(parsed.data);
          }}
          className="space-y-4"
        >
          <div>
            <Label htmlFor="meal-name">Meal name</Label>
            <Input
              id="meal-name"
              required
              maxLength={120}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                onDirty();
              }}
            />
          </div>
          <div>
            <Label htmlFor="meal-ingredients">Ingredients, one per line</Label>
            <Textarea
              id="meal-ingredients"
              rows={4}
              maxLength={2400}
              value={ingredients}
              onChange={(event) => {
                setIngredients(event.target.value);
                onDirty();
              }}
            />
            <p className="mt-1 text-xs text-ink-soft">
              These become your grocery list. Up to 30 ingredients.
            </p>
          </div>
          <div>
            <Label htmlFor="meal-nutrition">Nutrition note</Label>
            <Textarea
              id="meal-nutrition"
              rows={3}
              maxLength={300}
              value={nutrition}
              onChange={(event) => {
                setNutrition(event.target.value);
                onDirty();
              }}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" className="dark:text-paper">
              <Check size={16} />
              Apply meal
            </Button>
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            {meal && (
              <Button type="button" variant="ghost" onClick={() => onApply(null)}>
                Remove meal
              </Button>
            )}
          </div>
        </form>
        <div>
          <h4 className="font-semibold">Or choose a different idea</h4>
          <p className="mb-4 mt-1 text-xs leading-relaxed text-ink-soft">
            Examples to adapt. Substitutions are not nutritionally equivalent; check ingredients
            against your needs.
          </p>
          <Label htmlFor="meal-search" className="sr-only">
            Search meal ideas
          </Label>
          <Input
            id="meal-search"
            className="placeholder:text-ink-soft"
            type="search"
            placeholder="Search meals or ingredients"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <ul className="mt-3 max-h-80 overflow-y-auto">
            {ideas.map((idea) => (
              <li key={idea.name} className="border-b border-line">
                <button
                  type="button"
                  onClick={() => choose(idea)}
                  className="flex min-h-14 w-full items-center justify-between gap-3 rounded-md px-2 py-3 text-left text-sm hover:bg-surface-strong"
                >
                  <span>{idea.name}</span>
                  <ChevronRight size={16} className="shrink-0" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          {ideas.length === 0 && (
            <p className="mt-4 text-sm text-ink-soft">
              No matching ideas. Try another ingredient or write your own meal.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
