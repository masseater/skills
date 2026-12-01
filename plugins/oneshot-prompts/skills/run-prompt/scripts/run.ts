import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";
import { loadPrompts } from "../../../lib/prompts.ts";

const MODEL_IDS: Record<string, string> = { mythos: "claude-mythos-5-2" };
const ISOLATE_ARGS = [
  "--tools",
  "Bash,Write,Edit,Read",
  "--strict-mcp-config",
  "--disable-slash-commands",
  "--setting-sources",
  "project",
];
const USAGE = "usage: run.ts --model <model> [--effort <effort>] [--permission-mode <mode>] <id>";

const { values, positionals } = parseArgs({
  args: process.argv.slice(2),
  options: {
    model: { type: "string" },
    effort: { type: "string" },
    "permission-mode": { type: "string" },
  },
  allowPositionals: true,
});

const model = values.model ?? "";
const effort = values.effort;
const permissionMode = values["permission-mode"];
if (model === "" || positionals.length !== 1) {
  console.error(USAGE);
  process.exit(2);
}

const prompt = loadPrompts().find((candidate) => candidate.id === positionals[0]);
if (!prompt) {
  console.error(`no prompt with id ${positionals[0]}\n${USAGE}`);
  process.exit(1);
}

const result = spawnSync(
  "claude",
  [
    "-p",
    "--model",
    MODEL_IDS[model] ?? model,
    ...(effort ? ["--effort", effort] : []),
    ...(permissionMode ? ["--permission-mode", permissionMode] : []),
    ...ISOLATE_ARGS,
  ],
  {
    input: prompt.text,
    stdio: ["pipe", "inherit", "inherit"],
  },
);
if (result.error) {
  console.error(`could not run claude: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
