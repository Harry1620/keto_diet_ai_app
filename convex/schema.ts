import { defineSchema } from "convex/server";
import { careTables } from "./schema/care";
import { identityTables } from "./schema/identity";
import { knowledgeTables } from "./schema/knowledge";
import { operationTables } from "./schema/operations";
import { relationshipTables } from "./schema/relationships";

export default defineSchema({
  ...identityTables,
  ...relationshipTables,
  ...careTables,
  ...knowledgeTables,
  ...operationTables,
});
