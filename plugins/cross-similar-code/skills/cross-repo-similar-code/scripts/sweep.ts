import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { isRecord, parseJson } from "@r_masseater/masseater-utils/plugin-kit";
import { cacheRootOf } from "@r_masseater/masseater-utils/plugin-kit";
import { CACHE_SEGMENTS, ensureRuntime } from "../../../hooks/lib/runtime.ts";

const SOURCE = /\.(?:[cm]?[jt]sx?|vue|svelte|astro)$/;
const IGNORE = [
  "**/*.test.*",
  "**/*.spec.*",
  "**/*.d.ts",
  "**/fixtures/**",
  "**/patches/**",
  "**/generated/**",
  "**/dist/**",
  "**/vendor/**",
];
const PROBE_FILE = "no-such-file.ts";
const SEED_BATCH = 40;
const EMBED_ATTEMPTS = 8;
const WARM_FUNCTIONS = 300;
const DEFAULT_BUDGET_MINUTES = 150;
const MINUTE_MS = 60_000;

export type Unit = { repo: string; dir: string; shallow: boolean; files: string[] };
export type Side = { path: string; name: string; startLine: number; endLine: number };
export type Pair = { similarity: number; left: Side; right: Side };
type Completion = {
  capped: boolean;
  embedded: boolean;
  compared: boolean;
  reasons: string[];
  extracted: number;
  limit: number;
};

export function sourceFiles(listing: string): string[] {
  return listing
    .split("\0")
    .filter((file) => SOURCE.test(file))
    .sort();
}

export function split(unit: Unit): Unit[] {
  const children = new Map<string, string[]>();
  const loose: string[] = [];
  for (const file of unit.files) {
    const rest = unit.dir === "" ? file : file.slice(unit.dir.length + 1);
    const slash = rest.indexOf("/");
    if (slash === -1) {
      loose.push(file);
      continue;
    }
    const dir = unit.dir === "" ? rest.slice(0, slash) : `${unit.dir}/${rest.slice(0, slash)}`;
    children.set(dir, [...(children.get(dir) ?? []), file]);
  }
  const subs = [...children].map(([dir, files]) => ({
    repo: unit.repo,
    dir,
    shallow: false,
    files,
  }));
  return loose.length > 0 ? [...subs, { ...unit, shallow: true, files: loose }] : subs;
}

export function splittable(unit: Unit): boolean {
  return (
    !unit.shallow &&
    unit.files.some((file) => file.slice(unit.dir === "" ? 0 : unit.dir.length + 1).includes("/"))
  );
}

function numberAt(value: unknown, key: string): number {
  return isRecord(value) && typeof value[key] === "number" ? value[key] : 0;
}

const TRUNCATION = "token-truncation";

function embeddedWhole(completion: unknown, embedding: unknown): boolean {
  const skips = isRecord(completion) && Array.isArray(completion.skips) ? completion.skips : [];
  const embeddingSkips = skips.filter((skip) => isRecord(skip) && skip.phase === "embedding");
  return (
    isRecord(embedding) &&
    typeof embedding.total === "number" &&
    embedding.processed === embedding.total &&
    embeddingSkips.every((skip) => isRecord(skip) && skip.reason === TRUNCATION)
  );
}

export function readCompletion(report: unknown): Completion {
  const completion = isRecord(report) ? report.completion : undefined;
  const phases = isRecord(completion) && Array.isArray(completion.phases) ? completion.phases : [];
  const phase = (name: string) => phases.find((p) => isRecord(p) && p.phase === name);
  const status = (name: string) =>
    isRecord(phase(name)) ? (phase(name) as Record<string, unknown>).status : "missing";
  const limit = isRecord(completion) ? numberAt(completion.limits, "max_functions") : 0;
  const extracted = numberAt(phase("extraction"), "processed");
  const embedded =
    status("embedding") === "complete" || embeddedWhole(completion, phase("embedding"));
  const reasons = ["embedding", "comparison"]
    .filter((name) => (name === "embedding" ? !embedded : status(name) !== "complete"))
    .map((n) => `${n} ${String(status(n))}`);
  return {
    capped: limit > 0 && extracted >= limit,
    embedded,
    compared: status("comparison") === "complete",
    reasons,
    extracted,
    limit,
  };
}

function sideOf(value: unknown): Side | undefined {
  if (!isRecord(value) || typeof value.path !== "string" || typeof value.name !== "string")
    return undefined;
  return {
    path: value.path,
    name: value.name,
    startLine: numberAt(value, "start_line"),
    endLine: numberAt(value, "end_line"),
  };
}

export function readPairs(report: unknown): Pair[] {
  const candidates = isRecord(report) && Array.isArray(report.candidates) ? report.candidates : [];
  return candidates.flatMap((c) => {
    const left = isRecord(c) ? sideOf(c.left) : undefined;
    const right = isRecord(c) ? sideOf(c.right) : undefined;
    return left && right && isRecord(c)
      ? [{ similarity: numberAt(c, "similarity"), left, right }]
      : [];
  });
}

export function repoOf(file: string): string {
  return file.split("/")[0] ?? "";
}

export function crossRepo(pairs: Pair[]): Pair[] {
  const seen = new Set<string>();
  return pairs.filter((pair) => {
    if (repoOf(pair.left.path) === repoOf(pair.right.path)) return false;
    const key = [pair.left, pair.right]
      .map((s) => `${s.path}:${s.startLine}`)
      .sort()
      .join("|");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function largest(units: Unit[]): Unit | undefined {
  return units.toSorted((a, b) => b.files.length - a.files.length)[0];
}

export function warmTargets(unit: Unit, countOf: (unit: Unit) => number): Unit[] {
  if (countOf(unit) <= WARM_FUNCTIONS || !splittable(unit)) return [unit];
  return split(unit).flatMap((child) => warmTargets(child, countOf));
}

export function unitName(unit: Unit): string {
  const where = [unit.repo, unit.dir].filter((part) => part !== "").join("/");
  return `${where}${unit.shallow ? " (top files)" : ""}`;
}

class Work {
  readonly dir: string;
  readonly bin: string;
  private counter = 0;

  constructor(dir: string, bin: string) {
    this.dir = dir;
    this.bin = bin;
  }

  materialize(units: Unit[], clones: Map<string, string>): void {
    rmSync(this.dir, { recursive: true, force: true });
    mkdirSync(this.dir, { recursive: true });
    writeFileSync(
      path.join(this.dir, ".fallowrc.jsonc"),
      JSON.stringify({ similarCode: { ignore: IGNORE } }),
    );
    for (const unit of units) {
      const from = clones.get(unit.repo) ?? "";
      for (const file of unit.files) {
        const to = path.join(this.dir, unit.repo, file);
        mkdirSync(path.dirname(to), { recursive: true });
        copyFileSync(path.join(from, file), to);
      }
    }
  }

  run(files: string[]): { report: unknown; completion: Completion } {
    const out = path.join(this.dir, `.report-${this.counter++}.json`);
    const args = [
      "similar-code",
      "--format",
      "json",
      "--quiet",
      "-o",
      out,
      ...files.flatMap((f) => ["--file", f]),
    ];
    spawnSync(this.bin, args, { cwd: this.dir, stdio: "ignore", timeout: 1_000_000 });
    const parsed = parseJson(readFileSync(out, "utf8"));
    const report = parsed._tag === "Some" ? parsed.value : undefined;
    return { report, completion: readCompletion(report) };
  }
}

export type Plan = { roots: Unit[][]; unresolved: Unit[][] };

export function plan(units: Unit[], capped: (units: Unit[]) => boolean): Plan {
  const repos = new Set(units.map((u) => u.repo));
  if (repos.size < 2) return { roots: [], unresolved: [] };
  if (!capped(units)) return { roots: [units], unresolved: [] };
  if (units.length > 2) {
    const pairs = units.flatMap((a, i) =>
      units
        .slice(i + 1)
        .filter((b) => b.repo !== a.repo)
        .map((b) => [a, b]),
    );
    return merge(pairs.map((pair) => plan(pair, capped)));
  }
  const biggest = largest(units);
  if (!biggest || !splittable(biggest)) return { roots: [], unresolved: [units] };
  const other = units.filter((u) => u !== biggest);
  return merge(split(biggest).map((child) => plan([child, ...other], capped)));
}

function merge(plans: Plan[]): Plan {
  return { roots: plans.flatMap((p) => p.roots), unresolved: plans.flatMap((p) => p.unresolved) };
}

function seedsOf(units: Unit[]): string[] {
  const skip = largest(units);
  return units.filter((u) => u !== skip).flatMap((u) => u.files.map((f) => `${u.repo}/${f}`));
}

function sweepRoot(
  work: Work,
  units: Unit[],
  clones: Map<string, string>,
): { pairs: Pair[]; failed: string[] } {
  work.materialize(units, clones);
  const seeds = seedsOf(units);
  const pairs: Pair[] = [];
  const failed: string[] = [];
  let size = SEED_BATCH;
  for (let at = 0; at < seeds.length;) {
    const batch = seeds.slice(at, at + size);
    let result = work.run(batch);
    for (let attempt = 1; attempt < EMBED_ATTEMPTS && !result.completion.embedded; attempt++)
      result = work.run(batch);
    const { completion, report } = result;
    if (!completion.embedded) {
      failed.push(...completion.reasons);
      at += batch.length;
    } else if (!completion.compared && batch.length > 1) {
      size = Math.max(1, Math.floor(batch.length / 2));
    } else {
      if (!completion.compared) failed.push(...completion.reasons);
      pairs.push(...readPairs(report));
      at += batch.length;
    }
  }
  return { pairs, failed };
}

type Args = { reposDir: string; out: string; budgetMinutes: number };

function parseArgs(argv: string[]): Args {
  const value = (flag: string) => argv[argv.indexOf(flag) + 1];
  const reposDir = value("--repos");
  const out = value("--out");
  if (!reposDir || !out)
    throw new Error(
      "usage: node sweep.ts --repos <directory of checkouts> --out <result.json> [--budget-minutes <n>]",
    );
  const budget = Number(value("--budget-minutes") ?? DEFAULT_BUDGET_MINUTES);
  return {
    reposDir: path.resolve(reposDir),
    out: path.resolve(out),
    budgetMinutes: Number.isFinite(budget) && budget > 0 ? budget : DEFAULT_BUDGET_MINUTES,
  };
}

function listFiles(clone: string): string[] {
  const result = spawnSync("git", ["-C", clone, "ls-files", "-z"], {
    encoding: "utf8",
    maxBuffer: 1 << 28,
  });
  return sourceFiles(result.stdout);
}

function unitKey(unit: Unit): string {
  return [unit.repo, unit.dir, String(unit.shallow)].join("\0");
}

type State = {
  roots: Unit[][];
  unresolved: Unit[][];
  failed: string[];
  skipped: string[];
  pairs: Pair[];
  finished: boolean;
  startedAt: number;
};

function namesOf(units: Unit[]): string[] {
  return units.map(unitName);
}

function resultOf(state: State): Record<string, unknown> {
  const incomplete =
    !state.finished ||
    state.failed.length > 0 ||
    state.unresolved.length > 0 ||
    state.skipped.length > 0;
  return {
    complete: !incomplete,
    finished: state.finished,
    elapsedMinutes: Math.round((Date.now() - state.startedAt) / MINUTE_MS),
    roots: state.roots.map(namesOf),
    unresolved: state.unresolved.map(namesOf),
    failedPhases: [...new Set(state.failed)],
    skipped: [...new Set(state.skipped)],
    pairs: crossRepo(state.pairs).sort((a, b) => b.similarity - a.similarity),
  };
}

function warm(work: Work, target: Unit, clones: Map<string, string>): string[] {
  const seed = target.files[0];
  if (seed === undefined) return [];
  work.materialize([target], clones);
  const first = `${target.repo}/${seed}`;
  let result = work.run([first]);
  for (let attempt = 1; attempt < EMBED_ATTEMPTS && !result.completion.embedded; attempt++)
    result = work.run([first]);
  return result.completion.embedded
    ? []
    : result.completion.reasons.map((reason) => `warm ${unitName(target)}: ${reason}`);
}

async function main(): Promise<void> {
  const { reposDir, out, budgetMinutes } = parseArgs(process.argv.slice(2));
  const startedAt = Date.now();
  const deadline = startedAt + budgetMinutes * MINUTE_MS;
  const overBudget = () => Date.now() >= deadline;
  const clones = new Map(
    readdirSync(reposDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
      .map((entry) => [entry.name, path.join(reposDir, entry.name)] as const),
  );
  const units: Unit[] = [...clones].map(([repo, clone]) => ({
    repo,
    dir: "",
    shallow: false,
    files: listFiles(clone),
  }));
  const root = await cacheRootOf(CACHE_SEGMENTS);
  const bin = await ensureRuntime(root);
  const work = new Work(path.join(root, "work"), bin);
  const state: State = {
    roots: [],
    unresolved: [],
    failed: [],
    skipped: [],
    pairs: [],
    finished: false,
    startedAt,
  };
  const save = () => writeFileSync(out, JSON.stringify(resultOf(state), undefined, 2));
  save();

  const counts = new Map<string, number>();
  let limit = 0;
  const countOf = (unit: Unit): number => {
    const key = unitKey(unit);
    const known = counts.get(key);
    if (known !== undefined) return known;
    work.materialize([unit], clones);
    const { completion } = work.run([PROBE_FILE]);
    limit = Math.max(limit, completion.limit);
    counts.set(key, completion.extracted);
    return completion.extracted;
  };
  const capped = (candidate: Unit[]): boolean => {
    const total = candidate.reduce((sum, unit) => sum + countOf(unit), 0);
    return limit > 0 && total >= limit;
  };

  for (const target of units.flatMap((unit) => warmTargets(unit, countOf))) {
    if (overBudget()) {
      state.skipped.push(`not embedded before the budget ended: ${unitName(target)}`);
      continue;
    }
    state.failed.push(...warm(work, target, clones));
    save();
  }

  const planned = plan(units, capped);
  state.roots = planned.roots;
  state.unresolved = planned.unresolved;
  save();
  const swept: Unit[][] = [];
  state.roots = swept;
  for (const unitsOfRoot of planned.roots) {
    if (overBudget()) {
      state.skipped.push(`not compared before the budget ended: ${namesOf(unitsOfRoot).join(" + ")}`);
      continue;
    }
    const result = sweepRoot(work, unitsOfRoot, clones);
    swept.push(unitsOfRoot);
    state.pairs.push(...result.pairs);
    state.failed.push(...result.failed);
    save();
  }
  state.finished = true;
  save();
  process.exitCode = (resultOf(state).complete as boolean) ? 0 : 1;
}

if (process.argv[1] === import.meta.filename) await main();
