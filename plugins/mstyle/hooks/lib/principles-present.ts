import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

import { isObject } from "effect/Predicate";

export const PRINCIPLES_PLUGIN = "mstyle-principles";

const INSTALL = `/plugin install ${PRINCIPLES_PLUGIN}@masseater`;

export const MISSING = `${PRINCIPLES_PLUGIN} プラグインが有効になっていない。原則なしで作業してはならない。作業を始めず、持ち主に「${INSTALL} で ${PRINCIPLES_PLUGIN} を入れて有効にしてほしい」と伝えて止まること。ファイルの変更とコマンドは、${PRINCIPLES_PLUGIN} を入れるもの以外すべて止める。`;

const PREFIX = `${PRINCIPLES_PLUGIN}@`;

export function principlesEnabled(layers: readonly unknown[]): boolean {
  let enabled = false;
  for (const layer of layers) {
    const plugins =
      isObject(layer) && isObject(layer["enabledPlugins"]) ? layer["enabledPlugins"] : {};
    for (const [key, value] of Object.entries(plugins)) {
      if (key.startsWith(PREFIX) && typeof value === "boolean") {
        enabled = value;
      }
    }
  }
  return enabled;
}

export function settingsFiles(env: NodeJS.ProcessEnv): readonly string[] {
  const config = env["CLAUDE_CONFIG_DIR"] ?? path.join(homedir(), ".claude");
  const project = env["CLAUDE_PROJECT_DIR"] ?? process.cwd();
  return [
    path.join(config, "settings.json"),
    path.join(project, ".claude", "settings.json"),
    path.join(project, ".claude", "settings.local.json"),
    "/etc/claude-code/managed-settings.json",
  ];
}

const readLayer = (file: string): unknown => {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return {};
  }
};

export function principlesPresent(env: NodeJS.ProcessEnv): boolean {
  return principlesEnabled(settingsFiles(env).map(readLayer));
}

const FILE_TOOLS = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"]);

export function blocksWithoutPrinciples(call: {
  readonly toolName: string;
  readonly toolInput: Readonly<Record<string, unknown>>;
}): boolean {
  if (FILE_TOOLS.has(call.toolName)) {
    return true;
  }
  const command = call.toolInput["command"];
  return (
    call.toolName === "Bash" &&
    !(typeof command === "string" && command.includes(PRINCIPLES_PLUGIN))
  );
}
