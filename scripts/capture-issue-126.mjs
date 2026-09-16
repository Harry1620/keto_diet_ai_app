import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium, devices } from "@playwright/test";

const output = resolve("docs/pr-images/issue-126");
const baseUrl = process.env.CAPTURE_BASE_URL ?? "http://127.0.0.1:3000";
await mkdir(output, { recursive: true });

const browser = await chromium.launch();
for (const setup of [
  { name: "desktop", context: { viewport: { width: 1440, height: 1000 } } },
  { name: "mobile", context: devices["Pixel 7"] },
]) {
  const context = await browser.newContext(setup.context);
  const page = await context.newPage();
  await page.goto(`${baseUrl}/personal/meals`);
  await page.getByText("How your macros are divided").waitFor();
  const snapshot = page
    .locator('[data-slot="card"]')
    .filter({ hasText: "How your macros are divided" });
  await snapshot.screenshot({ path: resolve(output, `nutrition-text-${setup.name}.png`) });
  await context.close();
}
await browser.close();
