import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright") as typeof import("playwright");
const checkout = path.resolve(process.argv[2] ?? "");
const outDir = path.resolve(import.meta.dirname, "..", "assets");
const PORT = 5199;
const NEEDED = ["@tailwindcss/vite", "@vitejs/plugin-react", "@masseater.dev/ui"];

const hostOf = (): string => {
  const apps = path.join(checkout, "apps");
  const found = readdirSync(apps).find((name) => {
    const manifest = path.join(apps, name, "package.json");
    if (!existsSync(manifest)) {
      return false;
    }
    const text = readFileSync(manifest, "utf8");
    return NEEDED.every((dependency) => text.includes(`"${dependency}"`));
  });
  if (found === undefined) {
    throw new Error("no app in the checkout has tailwind, the react plugin and ui");
  }
  return path.join(apps, found);
};

const host = hostOf();
const staged = path.join(host, ".gallery");
rmSync(staged, { recursive: true, force: true });
cpSync(path.join(import.meta.dirname, "gallery"), staged, { recursive: true });
mkdirSync(outDir, { recursive: true });

const server = spawn(
  path.join(checkout, "node_modules", ".bin", "vp"),
  ["dev", "--config", ".gallery/vite.config.ts", ".gallery", "--port", String(PORT), "--strictPort"],
  { cwd: host, env: { ...process.env, MASSEATER_DEV: checkout }, stdio: "inherit" },
);

const ready = async (): Promise<void> => {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    const reached = await fetch(`http://localhost:${PORT}/`).then(
      (response) => response.ok,
      () => false,
    );
    if (reached) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("the dev server did not start");
};

try {
  await ready();
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 960, height: 320 } });
  await page.goto(`http://localhost:${PORT}/`);
  const ids = (await page.locator("[data-ids]").getAttribute("data-ids"))?.split(",") ?? [];
  for (const id of ids) {
    await page.goto(`http://localhost:${PORT}/?shot=${id}`);
    await page.locator("#root > *").first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.locator("#root > *").first().screenshot({ path: path.join(outDir, `${id}.png`) });
  }
  await browser.close();
} finally {
  server.kill();
  rmSync(staged, { recursive: true, force: true });
}
