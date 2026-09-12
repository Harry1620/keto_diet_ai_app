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
import type * as invitations from "../invitations.js";
import type * as lib_authz from "../lib/authz.js";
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
  invitations: typeof invitations;
  "lib/authz": typeof lib_authz;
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
