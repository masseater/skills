
import * as Context from "./Context.js";
import * as Effect from "./Effect.js";
import * as Layer from "./Layer.js";
import type { PlatformError } from "./PlatformError.js";
import * as Sink from "./Sink.js";
import * as Stream from "./Stream.js";

export type TypeId = "~effect/Stdio";

export declare const TypeId: TypeId;

export interface Stdio {
    readonly [TypeId]: TypeId;
    readonly args: Effect.Effect<ReadonlyArray<string>>;
    
    readonly stdinIsTerminal: Effect.Effect<boolean>;
    
    readonly stdoutIsTerminal: Effect.Effect<boolean>;
    
    readonly stderrIsTerminal: Effect.Effect<boolean>;
    stdout(options?: {
        readonly endOnDone?: boolean | undefined;
    }): Sink.Sink<void, string | Uint8Array, never, PlatformError>;
    stderr(options?: {
        readonly endOnDone?: boolean | undefined;
    }): Sink.Sink<void, string | Uint8Array, never, PlatformError>;
    readonly stdin: Stream.Stream<Uint8Array, PlatformError>;
}

export declare const Stdio: Context.Service<Stdio, Stdio>;

export declare const make: (options: Omit<Stdio, TypeId | "stdinIsTerminal" | "stdoutIsTerminal" | "stderrIsTerminal"> & Partial<Pick<Stdio, "stdinIsTerminal" | "stdoutIsTerminal" | "stderrIsTerminal">>) => Stdio;

export declare const layerTest: (impl: Partial<Stdio>) => Layer.Layer<Stdio>;
