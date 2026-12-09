import { cacheRootEffect } from "@r_masseater/masseater-utils/plugin-kit";
import { Effect, FileSystem, Option, Path, Record as Rec, Schema, Stream } from "effect";
import { Digest } from "effect/crypto";
import { ChildProcess } from "effect/process";

import { MODEL_ALIAS } from "./plamo.ts";

/** @hime5 plamo-ja.hooks.lib.runtime.llama-tag */
const LLAMA_TAG = "b12228";
/** @hime5 plamo-ja.hooks.lib.runtime.llama-releases */
const LLAMA_RELEASES = `https://github.com/ggml-org/llama.cpp/releases/download/${LLAMA_TAG}`;
/** @hime5 plamo-ja.hooks.lib.runtime.model-revision */
const MODEL_REVISION = "1cf96ae02133958a20074bfdfab76517bb737d00";
/** @hime5 plamo-ja.hooks.lib.runtime.model-base */
const MODEL_BASE = `https://huggingface.co/pfnet/plamo-3-translate-0.8b-GGUF/resolve/${MODEL_REVISION}`;
/** @hime5 plamo-ja.hooks.lib.runtime.model-file */
const MODEL_FILE = "plamo-3-translate-0.8b-Q4_K_M.gguf";
/** @hime5 plamo-ja.hooks.lib.runtime.template-file */
const TEMPLATE_FILE = "chat_template.jinja";
/** @hime5 plamo-ja.hooks.lib.runtime.context-size */
const CONTEXT_SIZE = "16384";
/** @hime5 plamo-ja.hooks.lib.runtime.success */
const SUCCESS = 0;

/** @hime5 plamo-ja.hooks.lib.runtime.pinned */
export interface Pinned {
  readonly name: string;
  readonly sha256: string;
}

const SERVER_ARCHIVES: Readonly<Record<string, Pinned>> = {
  "linux-x64": {
    name: `llama-${LLAMA_TAG}-bin-ubuntu-x64.tar.gz`,
    sha256: "61672e52aefe54ef3f90babf6a9fa4489f019ae61a5bdcd55d91caa6dc6e1cee",
  },
  "darwin-arm64": {
    name: `llama-${LLAMA_TAG}-bin-macos-arm64.tar.gz`,
    sha256: "253fd52bd0127e1d6627c35aec75694a94c72e3ce552c016dbb3b54be9084b3c",
  },
};

const MODEL_FILES: readonly Pinned[] = [
  { name: MODEL_FILE, sha256: "70891ec70dc7ab4205745a38307867c2881b99239f20327927633abfe4bc9ec6" },
  {
    name: TEMPLATE_FILE,
    sha256: "ad7eb87b161c6792be070d777a9f9da50c9e57a77e1fa5cca3a24b91b6bdb9e9",
  },
];

/** @hime5 plamo-ja.hooks.lib.runtime.local-hosts */
const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);

/** @hime5 plamo-ja.hooks.lib.runtime.runtime-segments */
export const RUNTIME_SEGMENTS = ["plamo-ja", "runtime"];

/** @hime5 plamo-ja.hooks.lib.runtime.runtime */
export interface Runtime {
  readonly server: string;
  readonly modelDir: string;
  readonly root: string;
}

const taggedError = Schema.TaggedError;

export class RuntimeFailed extends taggedError<RuntimeFailed, { readonly brand: unique symbol }>()(
  "RuntimeFailed",
  { message: Schema.String },
) {}

export const serverArchive = (platform: string, arch: string): Option.Option<Pinned> =>
  Rec.get(SERVER_ARCHIVES, `${platform}-${arch}`);

export const isLocalUrl = (url: string): boolean => LOCAL_HOSTS.has(new URL(url).hostname);

export const serverArgs = (port: string): readonly string[] => [
  "-m",
  MODEL_FILE,
  "-c",
  CONTEXT_SIZE,
  "--host",
  "127.0.0.1",
  "--port",
  port,
  "--alias",
  MODEL_ALIAS,
  "--chat-template-file",
  TEMPLATE_FILE,
  "--no-prefill-assistant",
  "--metrics",
];

const sha256Of = Effect.fn("sha256Of")(function* sha256Of(file: string) {
  const fs = yield* FileSystem.FileSystem;
  const digest = yield* Digest.Digest;
  const bytes = yield* fs.readFile(file);
  return yield* digest.digestHex(Digest.sha256, bytes);
});

const succeeded = Effect.fn("succeeded")(function* succeeded(
  command: string,
  args: readonly string[],
) {
  const handle = yield* ChildProcess.make(command, args, { stdin: "ignore", extendEnv: true });
  const output = yield* handle.all.pipe(Stream.decodeText(), Stream.mkString);
  const code = yield* handle.exitCode;
  yield* Effect.when(
    RuntimeFailed.make({ message: `${command} exited with ${code}: ${output}` }),
    Effect.succeed(Number(code) !== SUCCESS),
  );
}, Effect.scoped);

const isVerified = Effect.fn("isVerified")(function* isVerified(file: string, sha256: string) {
  const fs = yield* FileSystem.FileSystem;
  if (!(yield* fs.exists(file))) {
    return false;
  }
  return (yield* sha256Of(file)) === sha256;
});

/** @hime5 plamo-ja.hooks.lib.runtime.curl-args */
const CURL_ARGS = [
  "--fail",
  "--silent",
  "--show-error",
  "--location",
  "--retry",
  "3",
  "--continue-at",
  "-",
] as const;

const verifiedPart = Effect.fn("verifiedPart")(function* verifiedPart(
  file: string,
  sha256: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const partial = `${file}.part`;
  const actual = yield* sha256Of(partial);
  if (actual === sha256) {
    return yield* fs.rename(partial, file);
  }
  yield* fs.remove(partial, { force: true });
  return yield* RuntimeFailed.make({
    message: `plamo-ja: ${path.basename(file)} has sha256 ${actual}, expected ${sha256}`,
  });
});

/** @hime5 plamo-ja.hooks.lib.runtime.download */
interface Download {
  readonly url: string;
  readonly file: string;
  readonly sha256: string;
}

const fetchPinned = Effect.fn("fetchPinned")(function* fetchPinned(download: Download) {
  if (yield* isVerified(download.file, download.sha256)) {
    return;
  }
  yield* succeeded("curl", [...CURL_ARGS, "--output", `${download.file}.part`, download.url]);
  yield* verifiedPart(download.file, download.sha256);
});

const unpacked = Effect.fn("unpacked")(function* unpacked(
  root: string,
  archive: string,
  dir: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const staging = path.join(root, "staging");
  yield* fs.remove(staging, { recursive: true, force: true });
  yield* fs.makeDirectory(staging, { recursive: true });
  yield* succeeded("tar", ["-xzf", archive, "-C", staging]);
  yield* fs.rename(path.join(staging, `llama-${LLAMA_TAG}`), dir);
  yield* fs.remove(staging, { recursive: true, force: true });
  yield* fs.remove(archive, { force: true });
});

const installServer = Effect.fn("installServer")(function* installServer(
  root: string,
  archive: Pinned,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const dir = path.join(root, `llama-${LLAMA_TAG}`);
  const server = path.join(dir, "llama-server");
  if (yield* fs.exists(server)) {
    return server;
  }
  const file = path.join(root, archive.name);
  yield* fetchPinned({ url: `${LLAMA_RELEASES}/${archive.name}`, file, sha256: archive.sha256 });
  yield* unpacked(root, file, dir);
  return server;
});

const installModel = Effect.fn("installModel")(function* installModel(root: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const dir = path.join(root, `model-${MODEL_REVISION}`);
  yield* fs.makeDirectory(dir, { recursive: true });
  yield* Effect.forEach(
    MODEL_FILES,
    (pinned) =>
      fetchPinned({
        url: `${MODEL_BASE}/${pinned.name}`,
        file: path.join(dir, pinned.name),
        sha256: pinned.sha256,
      }),
    { concurrency: "unbounded", discard: true },
  );
  return dir;
});

/** @internal */
export const installRuntime = Effect.fn("installRuntime")(function* installRuntime() {
  const fs = yield* FileSystem.FileSystem;
  const archive = serverArchive(process.platform, process.arch);
  if (Option.isNone(archive)) {
    return Option.none<Runtime>();
  }
  const root = yield* cacheRootEffect(RUNTIME_SEGMENTS);
  yield* fs.makeDirectory(root, { recursive: true });
  const [server, modelDir] = yield* Effect.all(
    [installServer(root, archive.value), installModel(root)],
    { concurrency: "unbounded" },
  );
  return Option.some<Runtime>({ server, modelDir, root });
});

/** @hime5 plamo-ja.hooks.lib.runtime.append-to-log */
const APPEND_TO_LOG = 'exec "$@" >>"$PLAMO_JA_LOG" 2>&1';

/** @internal */
export const startRuntime = Effect.fn("startRuntime")(function* startRuntime(
  runtime: Runtime,
  port: string,
) {
  const path = yield* Path.Path;
  const server = yield* ChildProcess.make(
    "sh",
    ["-c", APPEND_TO_LOG, "sh", runtime.server, ...serverArgs(port)],
    {
      cwd: runtime.modelDir,
      detached: true,
      extendEnv: true,
      env: { PLAMO_JA_LOG: path.join(runtime.root, "server.log") },
      stdin: "ignore",
      stdout: "ignore",
      stderr: "ignore",
    },
  );
  yield* Effect.asVoid(server.unref);
}, Effect.scoped);
