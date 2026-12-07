import { runMain } from "@r_masseater/masseater-utils/node-main";

import { modVendorCommand } from "#/features/mod-vendor/index.ts";

modVendorCommand.pipe(runMain("mod-vendor"));
