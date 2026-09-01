import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const patterns = [
  /sk_(?:live|test)_[A-Za-z0-9]{20,}/,
  /sk-[A-Za-z0-9]{20,}/,
  /ghp_[A-Za-z0-9]{20,}/,
  /AKIA[0-9A-Z]{16}/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
];

const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"])
  .toString()
  .split("\0")
  .filter(Boolean);
const findings = [];

for (const file of files) {
  const content = readFileSync(file);
  if (content.includes(0)) continue;
  const text = content.toString("utf8");
  if (patterns.some((pattern) => pattern.test(text))) findings.push(file);
}

if (findings.length > 0) {
  console.error(`Potential secrets found in: ${findings.join(", ")}`);
  process.exit(1);
}

console.log(`${files.length} files checked for common secret formats.`);
