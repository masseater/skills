import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

export const PROJECT_TYPES = ["task", "research", "activity"] as const;

export type ProjectType = (typeof PROJECT_TYPES)[number];

export type Setup = {
  project: string;
  type: ProjectType;
  group: string | null;
};

const ASSETS = path.resolve(import.meta.dirname, "..", "assets");
const GROUP_PATTERN = /^grp-[0-9a-f]{12}$/;
const GROUP_BYTES = 6;
const USAGE =
  "usage: render-instructions.ts --project <name> --type task|research|activity [--nda [--group grp-<12 hex>]]";

export function newGroup(): string {
  return `grp-${randomBytes(GROUP_BYTES).toString("hex")}`;
}

function asset(name: string): string {
  return readFileSync(path.join(ASSETS, `${name}.txt`), "utf8").trim();
}

function checkedProject(project: string): string {
  if (project.trim() === "" || /["\n\r]/.test(project)) {
    throw new Error(
      "the project name must be the claude.ai Project name: not empty, with no double quote and no line break",
    );
  }
  return project;
}

function checkedGroup(group: string): string {
  if (!GROUP_PATTERN.test(group))
    throw new Error(`the group must look like grp-<12 hex digits>, got ${group}`);
  return group;
}

function blocksOf(setup: Setup): string[] {
  const restriction = setup.group === null ? "nda-other" : "nda-engagement";
  return ["common", setup.type, restriction].map(asset);
}

export function renderInstructions(setup: Setup): string {
  const project = checkedProject(setup.project);
  const group = setup.group === null ? "" : checkedGroup(setup.group);
  return `${blocksOf(setup)
    .join("\n\n")
    .replaceAll("{{PROJECT}}", project)
    .replaceAll("{{GROUP}}", group)}\n`;
}

function typeOf(value: string): ProjectType {
  const found = PROJECT_TYPES.find((type) => type === value);
  if (found === undefined) throw new Error(`--type must be one of ${PROJECT_TYPES.join(", ")}`);
  return found;
}

function groupOf(nda: boolean, given: string | undefined): string | null {
  if (!nda) return null;
  return given ?? newGroup();
}

function main(argv: string[]): void {
  const { values } = parseArgs({
    args: argv,
    options: {
      project: { type: "string" },
      type: { type: "string" },
      nda: { type: "boolean", default: false },
      group: { type: "string" },
    },
  });
  if (values.project === undefined || values.type === undefined) throw new Error(USAGE);
  if (values.group !== undefined && !values.nda) throw new Error("--group needs --nda");
  const group = groupOf(values.nda, values.group);
  process.stdout.write(
    renderInstructions({ project: values.project, type: typeOf(values.type), group }),
  );
  if (group !== null) process.stderr.write(`group=${group}\n`);
}

if (process.argv[1] === import.meta.filename) main(process.argv.slice(2));
