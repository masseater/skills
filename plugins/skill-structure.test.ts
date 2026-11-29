import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vite-plus/test";

const reason =
  "A distributed skill holds only what the model needs while using it. Move this to maintenance/ (maintenance/<skill>.md, maintenance/bin/, maintenance/<skill>/) so loading the skill does not carry maintainer context.";

const projectFile = /(^|\/)(package\.json|tsconfig[^/]*\.json|vite\.config\.[cm]?[jt]s|vitest\.config\.[cm]?[jt]s)$|\.[jt]sx$/;
const scriptFile = /\.[cm]?[jt]s$/;
const writeCall = /\b(writeFileSync|cpSync|renameSync|appendFileSync|copyFileSync)\(/;
const maintainerHeading =
  /^#{1,6}\s.*(メンテナンス|保守|更新手順|再生成|撮り直|maintenance|maintainer|regenerat)/im;
const testFile = /\.(test|spec)\.[cm]?[jt]sx?$/;

function maintainerSignals(file: string, text: string): string[] {
  const found: string[] = [];
  if (projectFile.test(file)) {
    found.push("a build project file (package.json, tsconfig, vite config or a .tsx source)");
  }
  if (scriptFile.test(file) && !testFile.test(file) && text.includes("import.meta.dirname") && writeCall.test(text)) {
    found.push("a script that writes files next to itself, which regenerates the skill's own files");
  }
  if (file.endsWith(".md") && maintainerHeading.test(text)) {
    found.push("a heading about maintaining, regenerating or updating the skill");
  }
  return found;
}

const pluginsRoot = import.meta.dirname;

function skillDirs(): string[] {
  return readdirSync(pluginsRoot, { withFileTypes: true })
    .filter((plugin) => plugin.isDirectory() && plugin.name !== "node_modules")
    .flatMap((plugin) => {
      const skills = path.join(pluginsRoot, plugin.name, "skills");
      if (!existsSync(skills)) {
        return [];
      }
      return readdirSync(skills, { withFileTypes: true, encoding: "utf8" }).flatMap((entry) => {
        return entry.isDirectory() ? [path.join(skills, entry.name)] : [];
      });
    });
}

function filesOf(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true, encoding: "utf8" })
    .filter((entry) => entry.isFile() && !entry.parentPath.split(path.sep).includes("node_modules"))
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)))
    .sort();
}

describe("maintainerSignals", () => {
  it("flags a build project", () => {
    expect(maintainerSignals("scripts/gallery/vite.config.ts", "")).not.toEqual([]);
    expect(maintainerSignals("scripts/gallery/main.tsx", "")).not.toEqual([]);
    expect(maintainerSignals("scripts/package.json", "{}")).not.toEqual([]);
  });

  it("flags a script that writes beside itself", () => {
    const text = 'const out = path.resolve(import.meta.dirname, "..", "assets");\nwriteFileSync(out, "");';
    expect(maintainerSignals("scripts/capture.ts", text)).not.toEqual([]);
  });

  it("flags a heading about updating the skill", () => {
    expect(maintainerSignals("usecases/retake.md", "# スクリーンショットを撮り直す\n")).not.toEqual([]);
    expect(maintainerSignals("SKILL.md", "## メンテナンス\n")).not.toEqual([]);
  });

  it("passes a script that writes to the path it is given", () => {
    const text = 'const [out] = process.argv.slice(2);\nwriteFileSync(out, "");';
    expect(maintainerSignals("scripts/build.ts", text)).toEqual([]);
  });

  it("passes a script that reads beside itself", () => {
    const text = 'readFileSync(path.join(import.meta.dirname, "theme.css"), "utf8");';
    expect(maintainerSignals("scripts/build.ts", text)).toEqual([]);
  });

  it("passes a test beside its script", () => {
    const text = 'import { build } from "./build.ts";\nconst work = path.join(import.meta.dirname, "x");\nwriteFileSync(work, "");';
    expect(maintainerSignals("scripts/build.spec.ts", text)).toEqual([]);
  });

  it("passes ordinary skill files", () => {
    expect(maintainerSignals("SKILL.md", "# skill\n\n## ルール\n")).toEqual([]);
    expect(maintainerSignals("assets/gallery.html", "<html></html>")).toEqual([]);
  });
});

describe("skill directories hold only consumer context", () => {
  const dirs = skillDirs();

  it("finds the skills", () => {
    expect(dirs.length).toBeGreaterThan(0);
  });

  it.each(dirs.map((dir) => [path.relative(pluginsRoot, dir), dir] as const))("%s", (_name, dir) => {
    const found = filesOf(dir).flatMap((file) => {
      const binary = /\.(png|jpe?g|gif|webp|pdf|woff2?)$/.test(file);
      const text = binary ? "" : readFileSync(path.join(dir, file), "utf8");
      return maintainerSignals(file, text).map((signal) => `${file}: ${signal}. ${reason}`);
    });
    expect(found).toEqual([]);
  });
});
