import path from "node:path";

export const LOADED_SEGMENTS: readonly string[] = ["mstyle", "principle-loaded"];

export const FILE_NAME = "PRINCIPLE.md";

export function principleOf(
  filePath: string,
  exists: (candidate: string) => boolean,
): string | undefined {
  if (!path.isAbsolute(filePath)) {
    return undefined;
  }
  let dir = path.dirname(filePath);
  for (;;) {
    const candidate = path.join(dir, FILE_NAME);
    if (candidate !== filePath && exists(candidate)) {
      return candidate;
    }
    const parent = path.dirname(dir);
    if (parent === dir || exists(path.join(dir, ".git"))) {
      return undefined;
    }
    dir = parent;
  }
}

export function instruction(principle: string): string {
  return `このファイルのライブラリには原則 ${principle} がある。このライブラリを読み進めたり変えたりする前に、Read で読む。`;
}
