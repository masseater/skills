import { principlesPresent } from "./lib/principles-present.ts";
import { startOutput } from "./lib/session-start.ts";

process.stdout.write(JSON.stringify(startOutput(principlesPresent(process.env))));
