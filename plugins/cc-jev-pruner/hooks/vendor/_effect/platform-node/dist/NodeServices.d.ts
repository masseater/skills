
import type { FileSystem } from "../../../effect/dist/FileSystem.js";
import * as Layer from "../../../effect/dist/Layer.js";
import type { Path } from "../../../effect/dist/Path.js";
import type { ChildProcessSpawner } from "../../../effect/dist/process/ChildProcessSpawner.js";
import type { Stdio } from "../../../effect/dist/Stdio.js";
import type { Terminal } from "../../../effect/dist/Terminal.js";

export type NodeServices = ChildProcessSpawner | FileSystem | Path | Stdio | Terminal;

export declare const layer: Layer.Layer<NodeServices>;
