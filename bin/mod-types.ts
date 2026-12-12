import { runMain } from "@r_masseater/node-repo/node-main";

import { modTypesCommand } from "#/mod-types/index.ts";

modTypesCommand.pipe(runMain("mod-types"));
