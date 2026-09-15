import { z } from "zod";

export const workspaceNameSchema = z
  .string()
  .trim()
  .min(2, "Enter a workspace name.")
  .max(100, "Enter a workspace name of up to 100 characters.");

// Workspace slugs are the /pro/<slug> path segment, so they stay lowercase and
// URL safe. Names that carry no latin characters still need a usable slug.
export function workspaceSlug(name: string) {
  const slug = name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
  return slug || "workspace";
}
