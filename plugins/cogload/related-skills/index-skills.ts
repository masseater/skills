import { asDocument, embed } from "@r_masseater/masseater-utils/model-server";

import { findSkills, skillRoots } from "./lib/catalog.ts";
import { releaseLock, takeLock } from "./lib/indexer.ts";
import { stateDirectory } from "./lib/state.ts";
import { documentOf, keyOf, missing, readVectors, writeVectors } from "./lib/vectors.ts";

const CHUNK = 32;
const TIMEOUT_MILLIS = 10 * 60 * 1000;

async function main(): Promise<void> {
  const directory = stateDirectory();
  if (!takeLock(directory)) {return;}
  try {
    const cwd = process.argv[2] ?? process.cwd();
    const skills = findSkills(skillRoots(cwd)).filter((skill) => skill.invocable);
    const vectors = readVectors(directory);
    const pending = missing(skills, vectors);
    for (let start = 0; start < pending.length; start += CHUNK) {
      const chunk = pending.slice(start, start + CHUNK);
      const embedded = await embed({
        texts: chunk.map((skill) => asDocument(documentOf(skill))),
        timeoutMillis: TIMEOUT_MILLIS,
      });
      chunk.forEach((skill, index) => {
        const vector = embedded[index];
        if (vector !== undefined) {vectors.set(keyOf(skill), vector);}
      });
      writeVectors(directory, vectors);
    }
  } finally {
    releaseLock(directory);
  }
}

await main().catch((error: unknown) => {
  process.stderr.write(`related-skills index: ${String(error)}\n`);
});
