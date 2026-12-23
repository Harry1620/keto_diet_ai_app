/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as accounts from "../accounts.js";
import type * as checkIns from "../checkIns.js";
import type * as clients from "../clients.js";
import type * as invitations from "../invitations.js";
import type * as lib_authz from "../lib/authz.js";
import type * as meals_generate from "../meals/generate.js";
import type * as meals_lib_conditions from "../meals/lib/conditions.js";
import type * as meals_lib_markers from "../meals/lib/markers.js";
import type * as meals_lib_recipes from "../meals/lib/recipes.js";
import type * as meals_lib_report from "../meals/lib/report.js";
import type * as meals_lib_targets from "../meals/lib/targets.js";
import type * as meals_lib_week from "../meals/lib/week.js";
import type * as meals_plans from "../meals/plans.js";
import type * as nutrition from "../nutrition.js";
import type * as schema_care from "../schema/care.js";
import type * as schema_identity from "../schema/identity.js";
import type * as schema_knowledge from "../schema/knowledge.js";
import type * as schema_operations from "../schema/operations.js";
import type * as schema_relationships from "../schema/relationships.js";
import type * as webhooks_clerk from "../webhooks/clerk.js";
import type * as workflows_contracts from "../workflows/contracts.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  accounts: typeof accounts;
  checkIns: typeof checkIns;
  clients: typeof clients;
  invitations: typeof invitations;
  "lib/authz": typeof lib_authz;
  "meals/generate": typeof meals_generate;
  "meals/lib/conditions": typeof meals_lib_conditions;
  "meals/lib/markers": typeof meals_lib_markers;
  "meals/lib/recipes": typeof meals_lib_recipes;
  "meals/lib/report": typeof meals_lib_report;
  "meals/lib/targets": typeof meals_lib_targets;
  "meals/lib/week": typeof meals_lib_week;
  "meals/plans": typeof meals_plans;
  nutrition: typeof nutrition;
  "schema/care": typeof schema_care;
  "schema/identity": typeof schema_identity;
  "schema/knowledge": typeof schema_knowledge;
  "schema/operations": typeof schema_operations;
  "schema/relationships": typeof schema_relationships;
  "webhooks/clerk": typeof webhooks_clerk;
  "workflows/contracts": typeof workflows_contracts;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
