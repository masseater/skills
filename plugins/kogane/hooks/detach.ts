import { fileURLToPath } from "node:url";

import { Effect } from "effect";
import { ChildProcess } from "effect/process";

/** @hime5 kogane.hooks-detach.server */
const SERVER = fileURLToPath(new URL("./serve.ts", import.meta.url));

/** @internal */
export const runDetached = Effect.fn("runDetached")(function* runDetached() {
  const handle = yield* ChildProcess.make(process.execPath, [SERVER], {
    detached: true,
    stdin: "ignore",
    stdout: "ignore",
    stderr: "ignore",
  });
  yield* Effect.asVoid(handle.unref);
}, Effect.scoped);
