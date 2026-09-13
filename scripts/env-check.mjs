import { readFileSync } from "node:fs";

const example = readFileSync(new URL("../.env.example", import.meta.url), "utf8");
const documented = new Set(
  example
    .split("\n")
    .filter((line) => /^[A-Z][A-Z0-9_]*=/.test(line))
    .map((line) => line.split("=", 1)[0]),
);

const requiredDocumentation = [
  "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
  "CLERK_SECRET_KEY",
  "CLERK_WEBHOOK_SIGNING_SECRET",
  "CLERK_JWT_ISSUER_DOMAIN",
  "NEXT_PUBLIC_CLERK_PROXY_URL",
  "NEXT_PUBLIC_CONVEX_URL",
  "CONVEX_DEPLOYMENT",
];

const missing = requiredDocumentation.filter((key) => !documented.has(key));

if (missing.length > 0) {
  console.error(`Missing environment documentation: ${missing.join(", ")}`);
  process.exit(1);
}

console.log(`${documented.size} environment variables documented.`);
