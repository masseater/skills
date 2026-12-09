import { Array as Arr, pipe } from "effect";

import type { Suggestion } from "#hooks/api/index.ts";

/** @hime5 kogane.hooks-ask-suggestions-suggestions-text.heading */
const HEADING =
  "kogane: these existing workspaces and installed dependencies may already do what this prompt needs. Read their AGENTS.md, README or bundled skills before building something new or saying it does not exist.";

/** @internal */
export const suggestionsText = (suggestions: readonly Suggestion[]): string =>
  pipe(
    suggestions,
    Arr.map(
      ({ kind, name, root, directory, description }) =>
        `- ${name} (${kind}, ${root}/${directory}): ${description}`,
    ),
    Arr.prepend(HEADING),
    Arr.join("\n"),
  );
