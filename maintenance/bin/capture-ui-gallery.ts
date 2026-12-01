import { spawn } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright") as typeof import("playwright");
const checkout = path.resolve(process.argv[2] ?? "");
const outDir = path.resolve(
  import.meta.dirname,
  "..",
  "..",
  "plugins",
  "masseater-skills",
  "skills",
  "build-ui",
  "assets",
);
const PORT = 5199;
const NEEDED = ["@tailwindcss/vite", "@vitejs/plugin-react", "@masseater.dev/ui"];

const escapeAttribute = (text: string): string =>
  text.replaceAll("&", "&amp;").replaceAll('"', "&quot;");

const page_ = (frames: readonly string[]): string => `<!doctype html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>build-ui</title>
<style>
body { font-family: system-ui, sans-serif; margin: 0 auto; max-width: 1040px; padding: 24px; }
h2 { font-size: 14px; margin: 32px 0 8px; }
iframe { border: 1px solid #e4e4e7; max-width: 100%; }
</style>
</head>
<body>
${frames.join("\n")}
</body>
</html>
`;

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
cpSync(path.join(import.meta.dirname, "..", "build-ui", "gallery"), staged, { recursive: true });
mkdirSync(outDir, { recursive: true });

const server = spawn(
  path.join(checkout, "node_modules", ".bin", "vp"),
  [
    "dev",
    "--config",
    ".gallery/vite.config.ts",
    ".gallery",
    "--port",
    String(PORT),
    "--strictPort",
  ],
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
  const page = await browser.newPage({ viewport: { width: 960, height: 320 } });
  await page.goto(`http://localhost:${PORT}/`);
  const ids = (await page.locator("[data-ids]").getAttribute("data-ids"))?.split(",") ?? [];
  const frames: string[] = [];
  for (const id of ids) {
    await page.goto(`http://localhost:${PORT}/?shot=${id}`);
    const shot = page.locator("#root > *").first();
    await shot.waitFor();
    await page.evaluate(() => document.fonts.ready);
    const box = await shot.boundingBox();
    const document = await page.evaluate(() => ({
      css: [...window.document.styleSheets]
        .flatMap((sheet) => [...sheet.cssRules].map((rule) => rule.cssText))
        .join("\n"),
      body: window.document.querySelector("#root")?.innerHTML ?? "",
    }));
    const srcdoc = `<!doctype html><html lang="ja"><head><meta charset="UTF-8"><style>${document.css}</style></head><body class="antialiased"><div id="root">${document.body}</div></body></html>`;
    frames.push(
      `<section id="${id}"><h2>${id}</h2><iframe title="${id}" width="${Math.ceil(box?.width ?? 960)}" height="${Math.ceil(box?.height ?? 320)}" srcdoc="${escapeAttribute(srcdoc)}"></iframe></section>`,
    );
  }
  writeFileSync(path.join(outDir, "gallery.html"), page_(frames));
  await browser.close();
} finally {
  server.kill();
  rmSync(staged, { recursive: true, force: true });
}
