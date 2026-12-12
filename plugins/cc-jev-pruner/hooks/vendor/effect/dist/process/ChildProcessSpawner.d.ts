
import * as Brand from "../Brand.js";
import * as Context from "../Context.js";
import * as Effect from "../Effect.js";
import type * as PlatformError from "../PlatformError.js";
import type * as Scope from "../Scope.js";
import type * as Sink from "../Sink.js";
import * as Stream from "../Stream.js";
import type { Command, KillOptions, Signal } from "./ChildProcess.js";

export type ExitCode = Brand.Branded<number, "ExitCode">;

export declare const ExitCode: Brand.Constructor<ExitCode>;

export type ExitStatus = {
    readonly _tag: "Exited";
    readonly code: ExitCode;
} | {
    readonly _tag: "Signaled";
    readonly signal: Signal;
};

export type ProcessId = Brand.Branded<number, "ProcessId">;

export declare const ProcessId: Brand.Constructor<ProcessId>;

export type Reref = Effect.Effect<void, PlatformError.PlatformError>;
declare const HandleTypeId = "~effect/process/ChildProcessSpawner/ChildProcessHandle";

export interface ChildProcessHandle {
    readonly [HandleTypeId]: typeof HandleTypeId;
    
    readonly pid: ProcessId;
    
    readonly exitCode: Effect.Effect<ExitCode, PlatformError.PlatformError>;
    
    readonly exitStatus: Effect.Effect<ExitStatus, PlatformError.PlatformError>;
    
    readonly isRunning: Effect.Effect<boolean, PlatformError.PlatformError>;
    
    readonly kill: (options?: KillOptions | undefined) => Effect.Effect<void, PlatformError.PlatformError>;
    
    readonly stdin: Sink.Sink<void, Uint8Array, never, PlatformError.PlatformError>;
    
    readonly stdout: Stream.Stream<Uint8Array, PlatformError.PlatformError>;
    
    readonly stderr: Stream.Stream<Uint8Array, PlatformError.PlatformError>;
    
    readonly all: Stream.Stream<Uint8Array, PlatformError.PlatformError>;
    
    readonly getInputFd: (fd: number) => Sink.Sink<void, Uint8Array, never, PlatformError.PlatformError>;
    
    readonly getOutputFd: (fd: number) => Stream.Stream<Uint8Array, PlatformError.PlatformError>;
    
    readonly unref: Effect.Effect<Reref, PlatformError.PlatformError>;
}

export declare const makeHandle: (params: Omit<ChildProcessHandle, typeof HandleTypeId>) => ChildProcessHandle;

export declare const make: (spawn: ChildProcessSpawner["Service"]["spawn"]) => ChildProcessSpawner["Service"];
declare const ChildProcessSpawner_base: Context.ServiceClass<ChildProcessSpawner, "effect/process/ChildProcessSpawner", {
    
    spawn(command: Command): Effect.Effect<ChildProcessHandle, PlatformError.PlatformError, Scope.Scope>;
    
    exitCode(command: Command): Effect.Effect<ExitCode, PlatformError.PlatformError>;
    
    streamString(command: Command, options?: {
        readonly includeStderr?: boolean | undefined;
    }): Stream.Stream<string, PlatformError.PlatformError>;
    
    streamLines(command: Command, options?: {
        readonly includeStderr?: boolean | undefined;
    }): Stream.Stream<string, PlatformError.PlatformError>;
    
    lines(command: Command, options?: {
        readonly includeStderr?: boolean | undefined;
    }): Effect.Effect<Array<string>, PlatformError.PlatformError>;
    
    string(command: Command, options?: {
        readonly includeStderr?: boolean | undefined;
    }): Effect.Effect<string, PlatformError.PlatformError>;
}>;

export declare class ChildProcessSpawner extends ChildProcessSpawner_base {
}
export {};
