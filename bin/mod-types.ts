import { runMain } from "@r_masseater/masseater-utils/node-main";

import { modTypesCommand } from "#/mod-types/index.ts";

modTypesCommand.pipe(runMain("mod-types"));
