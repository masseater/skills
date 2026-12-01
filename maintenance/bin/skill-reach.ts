import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";

const TOP = 3;
const DESCRIPTION_CAP = 1536;
const UNKNOWN_DESCRIPTION_CHARS = 550;
const DEFAULT_BUDGET = 30000;
const HUB = "masseater-style";
const ENTRY_OVERHEAD = 4;
const MIN_CHUNK = 12;

export interface ReachCase {
  readonly id: string;
  readonly date: string;
  readonly instruction: string;
  readonly rule: string;
  readonly markers: readonly string[];
  readonly source: string;
}

export interface Probe {
  readonly claudeVersion: string;
  readonly cwd: string;
  readonly addDirs: readonly string[];
  readonly names: readonly string[];
  readonly listingCount: number;
  readonly listingChars: number;
  readonly budget: number;
  readonly takenAt: string;
}

export interface Entry {
  readonly listed: string;
  readonly base: string;
  readonly directory: string | null;
  readonly description: string;
  readonly invocable: boolean;
}

export interface Verdict {
  readonly id: string;
  readonly foundIn: readonly string[];
  readonly written: boolean;
  readonly inline: boolean;
  readonly routedRank: number | null;
  readonly describedAmongFound: boolean;
  readonly descriptionRank: number | null;
  readonly chunkRank: number | null;
  readonly reachedBy: readonly ("inline" | "hub" | "listing")[];
  readonly reached: boolean;
}

export const frontmatterOf = (text: string): Readonly<Record<string, string>> => {
  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1];
  if (block === undefined) {
    return {};
  }
  const fields: Record<string, string> = {};
  let key: string | null = null;
  for (const line of block.split("\n")) {
    const head = /^([A-Za-z_-]+):\s*(.*)$/.exec(line);
    if (head !== null) {
      key = head[1] ?? null;
      fields[key ?? ""] = /^[>|][-+]?$/.test(head[2] ?? "") ? "" : (head[2] ?? "");
    } else if (key !== null && /^\s+\S/.test(line)) {
      fields[key] = `${fields[key] ?? ""} ${line.trim()}`;
    }
  }
  return Object.fromEntries(
    Object.entries(fields).map(([name, value]) => [
      name,
      value
        .replace(/^["']|["']$/g, "")
        .replace(/\s+/g, " ")
        .trim(),
    ]),
  );
};

const directoryOf = (
  listed: string,
  workspace: string,
  repositories: readonly string[],
): string | null => {
  const [scope, name] = listed.includes(":") ? listed.split(":") : [null, listed];
  const candidates: string[] = [];
  if (scope === null) {
    for (const repository of repositories) {
      candidates.push(path.join(workspace, repository, ".claude", "skills", name ?? ""));
    }
  } else {
    candidates.push(path.join(workspace, scope, ".claude", "skills", name ?? ""));
    candidates.push(path.join(workspace, "skills", "plugins", scope, "skills", name ?? ""));
    const cache = path.join(process.env["HOME"] ?? "", ".claude", "plugins", "cache");
    if (existsSync(cache)) {
      for (const marketplace of readdirSync(cache)) {
        const plugin = path.join(cache, marketplace, scope);
        if (existsSync(plugin)) {
          for (const version of readdirSync(plugin)) {
            candidates.push(path.join(plugin, version, "skills", name ?? ""));
          }
        }
      }
    }
  }
  return candidates.find((candidate) => existsSync(path.join(candidate, "SKILL.md"))) ?? null;
};

export const entryOf = (
  listed: string,
  workspace: string,
  repositories: readonly string[],
): Entry => {
  const base = listed.includes(":") ? (listed.split(":")[1] ?? listed) : listed;
  const directory = directoryOf(listed, workspace, repositories);
  if (directory === null) {
    return { listed, base, directory, description: "", invocable: true };
  }
  const fields = frontmatterOf(readFileSync(path.join(directory, "SKILL.md"), "utf8"));
  const combined = [fields["description"], fields["when_to_use"]].filter(Boolean).join(" ");
  return {
    listed,
    base,
    directory,
    description: combined.slice(0, DESCRIPTION_CAP),
    invocable: fields["disable-model-invocation"] !== "true",
  };
};

const markdownIn = (directory: string): readonly string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((dirent) => {
    const full = path.join(directory, dirent.name);
    if (dirent.name === "node_modules" || dirent.name === "assets") {
      return [];
    }
    if (dirent.isDirectory() || (dirent.isSymbolicLink() && statSync(full).isDirectory())) {
      return markdownIn(full);
    }
    return dirent.name.endsWith(".md") ? [full] : [];
  });

export const textOf = (directory: string): string =>
  markdownIn(directory)
    .map((file) => readFileSync(file, "utf8"))
    .join("\n");

const CJK = /[぀-ヿ㐀-鿿]+/gu;
const LATIN = /[a-z0-9][a-z0-9-]*/gu;

export const tokensOf = (text: string): readonly string[] => {
  const lower = text.toLowerCase();
  const words = (lower.match(LATIN) ?? []).filter((word) => word.length >= 2);
  const grams = (lower.match(CJK) ?? []).flatMap((run) =>
    run.length === 1
      ? [run]
      : Array.from({ length: run.length - 1 }, (_, index) => run.slice(index, index + 2)),
  );
  return [...words, ...grams];
};

type Vector = ReadonlyMap<string, number>;

const countOf = (tokens: readonly string[]): Map<string, number> => {
  const counts = new Map<string, number>();
  for (const token of tokens) {
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }
  return counts;
};

export const vectorsOf = (documents: readonly string[]): readonly Vector[] => {
  const counted = documents.map((document) => countOf(tokensOf(document)));
  const frequency = new Map<string, number>();
  for (const counts of counted) {
    for (const token of counts.keys()) {
      frequency.set(token, (frequency.get(token) ?? 0) + 1);
    }
  }
  return counted.map((counts) => {
    const weighted = new Map<string, number>();
    let norm = 0;
    for (const [token, count] of counts) {
      const weight =
        (1 + Math.log(count)) * Math.log(1 + documents.length / (frequency.get(token) ?? 1));
      weighted.set(token, weight);
      norm += weight * weight;
    }
    const length = Math.sqrt(norm) || 1;
    return new Map([...weighted].map(([token, weight]) => [token, weight / length]));
  });
};

const cosine = (left: Vector, right: Vector): number => {
  let sum = 0;
  for (const [token, weight] of left) {
    sum += weight * (right.get(token) ?? 0);
  }
  return sum;
};

interface Index {
  readonly idf: ReadonlyMap<string, number>;
  readonly vectors: readonly Vector[];
}

const weightOf = (
  counts: ReadonlyMap<string, number>,
  idf: ReadonlyMap<string, number>,
): Vector => {
  const weighted = new Map<string, number>();
  let norm = 0;
  for (const [token, count] of counts) {
    const weight = (1 + Math.log(count)) * (idf.get(token) ?? 0);
    weighted.set(token, weight);
    norm += weight * weight;
  }
  const length = Math.sqrt(norm) || 1;
  return new Map([...weighted].map(([token, weight]) => [token, weight / length]));
};

export const indexOf = (documents: readonly string[]): Index => {
  const counted = documents.map((document) => countOf(tokensOf(document)));
  const frequency = new Map<string, number>();
  for (const counts of counted) {
    for (const token of counts.keys()) {
      frequency.set(token, (frequency.get(token) ?? 0) + 1);
    }
  }
  const idf = new Map(
    [...frequency].map(([token, count]) => [token, Math.log(1 + documents.length / count)]),
  );
  return { idf, vectors: counted.map((counts) => weightOf(counts, idf)) };
};

export const scoresOf = (index: Index, query: string): readonly number[] => {
  const queryVector = weightOf(countOf(tokensOf(query)), index.idf);
  return index.vectors.map((vector) => cosine(queryVector, vector));
};

export interface Chunk {
  readonly skill: string;
  readonly text: string;
}

export const chunksOf = (entries: readonly Entry[]): readonly Chunk[] => {
  const seen = new Set<string>();
  const chunks: Chunk[] = [];
  for (const [directory, entry] of uniqueEntries(entries)) {
    for (const file of markdownIn(directory)) {
      let heading = "";
      const body = readFileSync(file, "utf8").replace(/^---\n[\s\S]*?\n---\n/u, "");
      for (const line of body.split("\n")) {
        const title = /^#{1,6}\s+(.*)$/.exec(line);
        const text = line.trim();
        if (title !== null) {
          heading = title[1] ?? "";
        } else if (text.length >= MIN_CHUNK && !seen.has(`${entry.base}\u0000${text}`)) {
          seen.add(`${entry.base}\u0000${text}`);
          chunks.push({ skill: entry.base, text: `${entry.base} ${heading} ${text}` });
        }
      }
    }
  }
  return chunks;
};

export const rankOf = (query: string, documents: readonly string[]): readonly number[] => {
  const [queryVector, ...documentVectors] = vectorsOf([query, ...documents]);
  const scores = documentVectors.map((vector) =>
    queryVector === undefined ? 0 : cosine(queryVector, vector),
  );
  const order = scores.map((_, index) => index).sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0));
  const ranks: number[] = Array.from({ length: documents.length }, () => 0);
  order.forEach((index, position) => {
    ranks[index] = position + 1;
  });
  return ranks;
};

export const describedUnder = (entries: readonly Entry[], budget: number): ReadonlySet<string> => {
  const invocable = entries.filter((entry) => entry.invocable);
  let used = invocable.reduce((sum, entry) => sum + entry.listed.length + ENTRY_OVERHEAD, 0);
  const described = new Set<string>();
  for (const entry of invocable) {
    const cost = entry.directory === null ? UNKNOWN_DESCRIPTION_CHARS : entry.description.length;
    if (used + cost > budget) {
      break;
    }
    used += cost;
    described.add(entry.listed);
  }
  return described;
};

const hubBullets = (
  hubText: string,
  known: ReadonlySet<string>,
): readonly { text: string; names: readonly string[] }[] => {
  const bullets: { text: string; names: string[] }[] = [];
  let heading = "";
  for (const line of hubText.split("\n")) {
    const title = /^#{1,6}\s+(.*)$/.exec(line);
    if (title !== null) {
      heading = title[1] ?? "";
    } else if (/^\s*[-*]\s/.test(line)) {
      const names = [...line.matchAll(/`([a-z0-9][a-z0-9-]*)`/g)]
        .map((match) => match[1] ?? "")
        .filter((name) => known.has(name));
      if (names.length > 0) {
        bullets.push({ text: `${heading} ${line}`, names });
      }
    }
  }
  return bullets;
};

export interface Context {
  readonly entries: readonly Entry[];
  readonly described: ReadonlySet<string>;
  readonly hubInline: string;
  readonly hubText: string;
  readonly chunks: readonly Chunk[];
  readonly chunkIndex: Index;
}

export const contextOf = (entries: readonly Entry[], budget: number): Context => {
  const hubs = entries.filter((entry) => entry.base === HUB && entry.directory !== null);
  const hub = hubs.find((entry) => entry.listed.includes(":")) ?? hubs[0];
  const hubInline =
    hub?.directory === null || hub === undefined
      ? ""
      : readFileSync(path.join(hub.directory ?? "", "SKILL.md"), "utf8");
  const chunks = chunksOf(entries);
  return {
    entries,
    described: describedUnder(entries, budget),
    hubInline,
    hubText: hubInline,
    chunks,
    chunkIndex: indexOf(chunks.map((chunk) => chunk.text)),
  };
};

export const uniqueEntries = (entries: readonly Entry[]): ReadonlyMap<string, Entry> => {
  const unique = new Map<string, Entry>();
  for (const entry of entries) {
    if (entry.directory !== null) {
      const real = realpathSync(entry.directory);
      if (!unique.has(real)) {
        unique.set(real, entry);
      }
    }
  }
  return unique;
};

export const divergedNames = (entries: readonly Entry[]): readonly string[] => {
  const hashes = new Map<string, Set<string>>();
  for (const [directory, entry] of uniqueEntries(entries)) {
    const hash = createHash("sha256").update(textOf(directory)).digest("hex");
    hashes.set(entry.base, (hashes.get(entry.base) ?? new Set<string>()).add(hash));
  }
  return [...hashes]
    .filter(([, set]) => set.size > 1)
    .map(([name]) => name)
    .sort();
};

export const markersMatch = (text: string, markers: readonly string[]): boolean => {
  const patterns = markers.map((marker) => new RegExp(marker, "iu"));
  return text.split("\n").some((line) => patterns.every((pattern) => pattern.test(line)));
};

export const evaluate = (reachCase: ReachCase, context: Context, TOP_K: number = TOP): Verdict => {
  const unique = uniqueEntries(context.entries);
  const foundIn = [
    ...new Set(
      [...unique.keys()]
        .filter((directory) => markersMatch(textOf(directory), reachCase.markers))
        .map((directory) => unique.get(directory)?.base ?? ""),
    ),
  ].sort();
  const written = foundIn.length > 0;
  const inline = markersMatch(context.hubInline, reachCase.markers);
  const known = new Set(context.entries.map((entry) => entry.base));
  const bullets = hubBullets(context.hubText, known);
  const bulletRanks = rankOf(
    reachCase.instruction,
    bullets.map((bullet) => bullet.text),
  );
  const routed = bullets
    .map((bullet, index) =>
      bullet.names.some((name) => foundIn.includes(name)) ? (bulletRanks[index] ?? null) : null,
    )
    .filter((rank): rank is number => rank !== null);
  const routedRank = routed.length === 0 ? null : Math.min(...routed);
  const names = [...new Set(context.entries.map((entry) => entry.base))];
  const documents = names.map((name) => {
    const entry = context.entries.find(
      (candidate) => candidate.base === name && candidate.invocable,
    );
    return `${name} ${entry?.description ?? ""}`;
  });
  const nameRanks = rankOf(reachCase.instruction, documents);
  const foundRanks = foundIn
    .map((name) => nameRanks[names.indexOf(name)] ?? null)
    .filter((rank): rank is number => rank !== null);
  const descriptionRank = foundRanks.length === 0 ? null : Math.min(...foundRanks);
  const describedAmongFound = context.entries.some(
    (entry) => foundIn.includes(entry.base) && context.described.has(entry.listed),
  );
  const scores = scoresOf(context.chunkIndex, reachCase.instruction);
  const goldScores = context.chunks
    .map((chunk, index) =>
      markersMatch(chunk.text, reachCase.markers) ? (scores[index] ?? 0) : null,
    )
    .filter((score): score is number => score !== null);
  const chunkRank =
    goldScores.length === 0
      ? null
      : 1 + scores.filter((score) => score > Math.max(...goldScores)).length;
  const reachedBy: ("inline" | "hub" | "listing")[] = [];
  if (written && inline) {
    reachedBy.push("inline");
  }
  if (written && routedRank !== null && routedRank <= TOP_K) {
    reachedBy.push("hub");
  }
  if (written && describedAmongFound && descriptionRank !== null && descriptionRank <= TOP_K) {
    reachedBy.push("listing");
  }
  return {
    id: reachCase.id,
    foundIn,
    written,
    inline,
    routedRank,
    describedAmongFound,
    descriptionRank,
    chunkRank,
    reachedBy,
    reached: reachedBy.length > 0,
  };
};

const percent = (count: number, total: number): string =>
  total === 0 ? "-" : `${((100 * count) / total).toFixed(1)}%`;

export const report = (
  cases: readonly ReachCase[],
  verdicts: readonly Verdict[],
  probe: Probe,
  context: Context,
): string => {
  const total = verdicts.length;
  const count = (predicate: (verdict: Verdict) => boolean): number =>
    verdicts.filter(predicate).length;
  const described = context.entries.filter((entry) => context.described.has(entry.listed)).length;
  const invocable = context.entries.filter((entry) => entry.invocable).length;
  const diverged = divergedNames(context.entries);
  const lines = [
    `# skill-reach ${probe.takenAt}`,
    "",
    `- Claude Code ${probe.claudeVersion}, cwd ${probe.cwd}, add-dir ${probe.addDirs.length}`,
    `- listing: ${probe.listingCount} skills, ${probe.listingChars} chars, budget ${probe.budget} (${percent(Math.min(probe.budget, probe.listingChars), probe.listingChars)} fits)`,
    `- descriptions shown (modeled): ${described} of ${invocable} (${percent(described, invocable)})`,
    `- names listed from several copies whose text differs: ${diverged.length}${diverged.length === 0 ? "" : ` (${diverged.slice(0, 12).join(", ")}${diverged.length > 12 ? ", …" : ""})`}`,
    "",
    `## reach (top ${TOP})`,
    "",
    `- cases: ${total}`,
    `- rule written in some skill: ${count((v) => v.written)} (${percent(
      count((v) => v.written),
      total,
    )})`,
    `- **reached: ${count((v) => v.reached)} (${percent(
      count((v) => v.reached),
      total,
    )})**`,
    `- by channel: inline ${count((v) => v.reachedBy.includes("inline"))}, hub ${count((v) => v.reachedBy.includes("hub"))}, listing ${count((v) => v.reachedBy.includes("listing"))}`,
    `- description rank ≤${TOP}: ${count((v) => v.written && v.descriptionRank !== null && v.descriptionRank <= TOP)}, ≤10: ${count((v) => v.written && v.descriptionRank !== null && v.descriptionRank <= 10)}`,
    "",
    `- rule-level retrieval (every rule line of every skill is a candidate): rank ≤${TOP}: ${count((v) => v.chunkRank !== null && v.chunkRank <= TOP)}, ≤10: ${count((v) => v.chunkRank !== null && v.chunkRank <= 10)}`,
    "",
    "## per case",
    "",
    "| id | written | inline | hub rank | described | desc rank | rule rank | reached | found in |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...verdicts.map(
      (v) =>
        `| ${v.id} | ${v.written ? "y" : "**no**"} | ${v.inline ? "y" : ""} | ${v.routedRank ?? ""} | ${v.describedAmongFound ? "y" : ""} | ${v.descriptionRank ?? ""} | ${v.chunkRank ?? ""} | ${v.reached ? "y" : "**no**"} | ${v.foundIn.join(", ")} |`,
    ),
    "",
    "## not written in any skill",
    "",
    ...cases
      .filter((_, index) => verdicts[index]?.written === false)
      .map((c) => `- ${c.id}: ${c.rule}`),
    "",
    "## written but not reached",
    "",
    ...cases
      .filter((_, index) => verdicts[index]?.written === true && verdicts[index]?.reached === false)
      .map((c) => `- ${c.id}: ${c.rule}`),
  ];
  return `${lines.join("\n")}\n`;
};

const budgetOf = (log: string): { count: number; chars: number; budget: number } => {
  const match = /Skill listing over budget: (\d+) skills, (\d+) chars > (\d+) budget/.exec(log);
  if (match === null) {
    return { count: 0, chars: 0, budget: DEFAULT_BUDGET };
  }
  return { count: Number(match[1]), chars: Number(match[2]), budget: Number(match[3]) };
};

export const probeOf = (
  workspace: string,
  repositories: readonly string[],
  pluginDirs: readonly string[],
): Probe => {
  const log = path.join(tmpdir(), `skill-reach-${process.pid}.log`);
  const args = [
    "-p",
    "ok",
    "--max-turns",
    "1",
    "--debug-file",
    log,
    "--output-format",
    "stream-json",
    "--verbose",
  ];
  for (const repository of repositories) {
    args.push("--add-dir", path.join(workspace, repository));
  }
  for (const pluginDir of pluginDirs) {
    args.push("--plugin-dir", path.resolve(pluginDir));
  }
  const output = execFileSync("claude", args, {
    cwd: workspace,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  const init = output
    .trim()
    .split("\n")
    .map(
      (line) =>
        JSON.parse(line) as {
          type?: string;
          subtype?: string;
          skills?: string[];
          claude_code_version?: string;
          model?: string;
        },
    )
    .find((event) => event.type === "system" && event.subtype === "init");
  const logged = budgetOf(readFileSync(log, "utf8"));
  return {
    claudeVersion: init?.claude_code_version ?? "",
    cwd: workspace,
    addDirs: repositories,
    names: init?.skills ?? [],
    listingCount: logged.count,
    listingChars: logged.chars,
    budget: logged.budget,
    takenAt: new Date().toISOString().slice(0, 10),
  };
};

const main = (): void => {
  const { values } = parseArgs({
    options: {
      cases: { type: "string" },
      probe: { type: "string" },
      "take-probe": { type: "string" },
      workspace: { type: "string", default: path.resolve(import.meta.dirname, "..", "..", "..") },
      repositories: { type: "string", default: "" },
      "plugin-dir": { type: "string", multiple: true, default: [] },
      json: { type: "boolean", default: false },
    },
  });
  const workspace = path.resolve(values.workspace ?? "");
  const repositories = (values.repositories ?? "").split(",").filter(Boolean);
  if (values["take-probe"] !== undefined) {
    writeFileSync(
      values["take-probe"],
      `${JSON.stringify(probeOf(workspace, repositories, values["plugin-dir"] ?? []), null, 2)}\n`,
    );
    return;
  }
  if (values.cases === undefined || values.probe === undefined) {
    throw new Error(
      "pass --cases <file> and --probe <file>, or --take-probe <file> to take a probe",
    );
  }
  const cases = JSON.parse(readFileSync(values.cases, "utf8")) as readonly ReachCase[];
  const probe = JSON.parse(readFileSync(values.probe, "utf8")) as Probe;
  const entries = probe.names.map((name) => entryOf(name, workspace, probe.addDirs));
  const context = contextOf(entries, probe.budget);
  const verdicts = cases.map((reachCase) => evaluate(reachCase, context));
  process.stdout.write(
    values.json
      ? `${JSON.stringify(verdicts, null, 2)}\n`
      : report(cases, verdicts, probe, context),
  );
};

if (import.meta.main) {
  main();
}
