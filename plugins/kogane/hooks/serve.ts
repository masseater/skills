import { runMain } from "@r_masseater/node-repo/node-main";
import { Effect } from "effect";

import { dataDirectory } from "#/hooks/config/index.ts";
import { serve } from "#/hooks/serve-suggestions/index.ts";

if (import.meta.main) {
  dataDirectory.pipe(Effect.flatMap(serve), runMain("kogane"));
}
