# Nutrition notebook

Nutrition is available at `/personal/nutrition` through the Personal navigation. Generated meal plans remain at `/personal/meals`; the notebook stores its own weekly plans independently. Its direction contract lives in `src/components/nutrition/nutrition-workspace.tsx`; `docs/design-system.md` remains the canonical visual authority. The extension uses shared controls and Tailwind utilities, textual meal tables, and nutrition descriptions in words. It introduces no food photos, raster assets, or macro charts.

## Planning and editing

Each week begins on Monday and contains seven days with breakfast, lunch, and dinner slots. Users can move between weeks or return to the current week. An empty plan offers an editable example week. The count above the table reports occupied slots out of 21.

Selecting a slot opens an inline editor for its meal name, ingredients, and nutrition note. Ingredients use one line per item. Users can search the static meal ideas by name or ingredient, load an idea into the editor, revise it, apply it, cancel it, or remove an existing meal. Applying changes updates the local week; users must select Save changes to persist it. An unfinished meal edit must be applied or canceled before saving the week.

The nutrition rail shows today's meal notes for the current week and Monday's notes for other weeks. Weekly notes remain attached to the selected week. The grocery list derives from its meals, merges ingredient names after trimming and case normalization, sorts them alphabetically, and counts how many meals use each ingredient. Repeated ingredients within one meal count once. Checkboxes record ingredients already available; replacing or removing meals drops checked keys that no longer occur. Quantities are not calculated.

Week navigation with unsaved changes offers save and continue, discard and continue, or stay. Browser unload protection also applies while the plan or meal editor has unsaved changes. Save failures preserve local edits and display an error. Printing includes the plan, groceries, and notes, with editing controls hidden.

## Persistence

With both `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `NEXT_PUBLIC_CONVEX_URL`, the component uses `api.nutrition.getWeek` and `api.nutrition.saveWeek`. Both server handlers resolve the active user through `activeUser`. Records belong to that user's ID and Monday week key, queried through `nutritionWeeks.by_owner_week`. Each stores validated plan JSON, a revision, and an update timestamp. A week with no saved record starts empty. The UI labels this mode "Private to your account".

Without the complete connection configuration, the fallback uses `sessionStorage`. Its key contains the week and either the Clerk user ID, guest scope, or demo scope. The UI states "Demo · saved in this browser tab only". This is tab-session storage, not account persistence or cross-device sync. The current week initially contains sample meals; other weeks start empty. Unreadable or invalid stored data produces a warning and a fresh week. Saving replaces that unreadable copy. Storage failures retain local edits and show the save error.

## Validation and concurrent changes

The shared Zod schemas in `src/features/nutrition/model.ts` validate demo reads, local saves, and Convex reads and writes. A week key must be a real calendar date in `YYYY-MM-DD` form and fall on Monday. The plan requires exactly seven days of three nullable meal slots, notes up to 2,000 characters, and at most 630 checked ingredient keys of up to 80 characters each.

Meal names trim whitespace and require 1 to 120 characters. A meal allows up to 30 ingredients, each trimmed and 1 to 80 characters long, plus a trimmed nutrition note up to 300 characters. Convex rejects plan JSON over 100,000 characters before parsing. The editor also applies field limits and displays the first meal validation error.

Saves send the revision loaded by the client. Convex compares it with the stored revision, using zero for an absent record, and increments it only after a match. A mismatch rejects the write with instructions to copy changes and reload. The client retains its draft; there is no automatic merge or overwrite of a newer server revision.

## Scope and verification limits

Meal ideas are static illustrative examples. This extension makes no AI calls, calculates no macros or portions, and does not prescribe a diet or claim clinical suitability. Substitutions are not presented as nutritionally equivalent. Users supply their own preferences and notes.

The connected persistence implementation has not received live authenticated end-to-end verification. Source review or demo checks do not establish that Clerk identity, deployed Convex functions, account isolation, and revision conflicts work together in a live environment. Those flows require an authenticated integration check before claiming full production verification.
