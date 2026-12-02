import { startOutput } from "./lib/session-start.ts";

process.stdout.write(JSON.stringify(startOutput()));
