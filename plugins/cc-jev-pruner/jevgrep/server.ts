import { runMainWith } from "@r_masseater/masseater-utils/node-main";
import { Layer } from "effect";
import { McpProtocol, McpServer } from "effect/ai";
import { Digest } from "effect/crypto";

import { Handlers } from "#jevgrep/handlers.ts";
import { JevgrepTools } from "#jevgrep/tools.ts";
import { ParsersLive } from "#jevgrep/tree.ts";
import { TypeScriptParserLive } from "#jevgrep/typescript-parser-live.ts";

/** @hime5 cc-jev-pruner.jevgrep-server.server */
const Server = McpServer.layerStdio({
  name: "jevgrep",
  version: "1.0.0",
  protocols: [McpProtocol.v2025_11_25, McpProtocol.v2025_06_18, McpProtocol.v2025_03_26],
  registrations: McpServer.toolkit(JevgrepTools).pipe(Layer.provide(Handlers)),
  onStdinEnd: "interrupt",
});

runMainWith({
  serviceName: "jevgrep",
  services: Layer.mergeAll(Digest.layerWebCrypto, ParsersLive, TypeScriptParserLive),
})(Server.pipe(Layer.launch));
