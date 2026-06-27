# Obsidian Vault Contract

Keto AI uses an Obsidian vault as the editable knowledge source for recipes and nutrition notes. The production vault should live outside the repository and be referenced with `OBSIDIAN_VAULT_PATH`. The repository also keeps a tiny sample fixture at `backend/fixtures/obsidian-vault` for demos, tests, and local validation.

## Environment

```env
OBSIDIAN_VAULT_PATH=C:\Users\Harshfree\Documents\KetoAI-Vault
```

If `OBSIDIAN_VAULT_PATH` is missing, local scripts fall back to the in-repo fixture.

## Backend Commands

Run these from `backend/`.

```bash
npm run ingest:knowledge
npm run validate:recipes
npm run ingest:knowledge:persist
npm run ingest:knowledge -- --organization-id ORGANIZATION_UUID --persist
```

- `ingest:knowledge` scans the configured vault and prints valid/invalid recipes without database writes.
- `validate:recipes` exits non-zero when any recipe is invalid.
- `ingest:knowledge:persist` scans and attempts Supabase upserts when Supabase env vars are configured.
- `ingest:knowledge -- --organization-id ... --persist` persists the configured vault as custom knowledge for one organization.

The sample fixture intentionally contains one invalid recipe, so `validate:recipes` is expected to fail against the fixture.

## Backend API

Authenticated routes are available under:

```txt
GET  /api/knowledge/ingest/status
POST /api/knowledge/ingest
```

`POST /api/knowledge/ingest` accepts:

```json
{ "persist": true, "organizationId": "ORGANIZATION_UUID" }
```

When `persist` is omitted or false, the endpoint only scans and reports the vault. When `organizationId` is omitted, persisted rows remain in the default/global knowledge library. When `organizationId` is provided, the authenticated user must be an owner, admin, or practitioner in that organization.

## Folder Structure

```txt
KetoAI-Vault/
  Recipes/
    Breakfast/
    Lunch/
    Snacks/
    Dinner/
  Research/
  Blogs/
  YouTube Summaries/
  Clinical Nutrition Notes/
  Templates/
```

## Recipe Notes

Only notes with `type: recipe` are eligible for meal planning.

Required frontmatter:

```yaml
type: recipe
title: Paneer Bhurji with Salad
meal_type: breakfast
diet:
  - keto
  - vegetarian
supports:
  - vitamin_d
  - weight_loss
conditions:
  - vitamin_d_low
protein: 24
fat: 28
net_carbs: 6
calories: 380
fiber: 3
vegetarian: true
vegan: false
non_veg: false
contains_dairy: true
contains_eggs: false
contains_meat: false
contains_seafood: false
keto_safe: true
servings: 1
prep_minutes: 10
cook_minutes: 15
```

Required fields:

- `type`
- `title`
- `meal_type`
- `diet`
- `supports`
- `protein`
- `fat`
- `net_carbs`
- `calories`
- `vegetarian`
- `vegan`
- `non_veg`
- `keto_safe`

Allowed `meal_type` values:

- `breakfast`
- `lunch`
- `snack`
- `dinner`

## Non-Recipe Notes

Research, blog, YouTube summary, and clinical nutrition notes use lighter metadata.

```yaml
type: clinical_note
title: Vitamin D and Keto Food Sources
topics:
  - vitamin_d
  - keto
supports:
  - vitamin_d_low
source_url:
review_status: draft
```

## Recipe Validation Rules

The validation script rejects recipe notes when:

- `keto_safe` is not `true`
- `net_carbs` is missing or above `12g` per meal
- Required macros are missing
- Required diet flags are missing
- The recipe contains forbidden foods without an explicit keto-safe override

Forbidden foods:

- rice
- wheat
- sugar
- jaggery
- maida
- potato
- banana
- mango
- grapes
- high-carb flour
- processed sweeteners

Use `keto_safe_override: true` only for a recipe that mentions a forbidden term in a safe explanatory context.
