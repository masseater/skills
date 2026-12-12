import { runMain } from "@r_masseater/node-repo/node-main";

import { modVendorCommand } from "#/mod-vendor/index.ts";

modVendorCommand.pipe(runMain("mod-vendor"));
