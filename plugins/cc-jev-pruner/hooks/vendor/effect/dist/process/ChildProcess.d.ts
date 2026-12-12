import type * as Duration from "../Duration.js";
import type * as Effect from "../Effect.js";
import type * as PlatformError from "../PlatformError.js";
import type * as Redacted from "../Redacted.js";
import type * as Scope from "../Scope.js";
import type * as Sink from "../Sink.js";
import type * as Stream from "../Stream.js";
import { type ChildProcessHandle, ChildProcessSpawner } from "./ChildProcessSpawner.js";
import * as CommandLine from "./CommandLine.js";

export type Command = StandardCommand | PipedCommand;

export interface StandardCommand extends Effect.Effect<ChildProcessHandle, PlatformError.PlatformError, ChildProcessSpawner | Scope.Scope> {
    readonly _tag: "StandardCommand";
    readonly command: string;
    readonly args: ReadonlyArray<CommandLine.Word>;
    readonly options: CommandOptions;
}

export interface PipedCommand extends Effect.Effect<ChildProcessHandle, PlatformError.PlatformError, ChildProcessSpawner | Scope.Scope> {
    readonly _tag: "PipedCommand";
    readonly left: Command;
    readonly right: Command;
    readonly options: PipeOptions;
}

export type PipeFromOption = "stdout" | "stderr" | "all" | `fd${number}`;

export type PipeToOption = "stdin" | `fd${number}`;

export interface PipeOptions {
    
    readonly from?: PipeFromOption | undefined;
    
    readonly to?: PipeToOption | undefined;
}

export type CommandInput = "pipe" | "inherit" | "ignore" | "overlapped" | number | Stream.Stream<Uint8Array, PlatformError.PlatformError>;

export type CommandOutput = "pipe" | "inherit" | "ignore" | "overlapped" | number | Sink.Sink<Uint8Array, Uint8Array, never, PlatformError.PlatformError>;

export type Signal = "SIGABRT" | "SIGALRM" | "SIGBUS" | "SIGCHLD" | "SIGCONT" | "SIGEMT" | "SIGFPE" | "SIGHUP" | "SIGILL" | "SIGINT" | "SIGIO" | "SIGIOT" | "SIGKILL" | "SIGPIPE" | "SIGPOLL" | "SIGPROF" | "SIGPWR" | "SIGQUIT" | "SIGSEGV" | "SIGSTKFLT" | "SIGSTOP" | "SIGSYS" | "SIGTERM" | "SIGTRAP" | "SIGTSTP" | "SIGTTIN" | "SIGTTOU" | "SIGUNUSED" | "SIGURG" | "SIGUSR1" | "SIGUSR2" | "SIGVTALRM" | "SIGWINCH" | "SIGXCPU" | "SIGXFSZ" | "SIGBREAK" | "SIGLOST" | "SIGINFO";

export type Encoding = "ascii" | "utf8" | "utf-8" | "utf16le" | "utf-16le" | "ucs2" | "ucs-2" | "base64" | "base64url" | "latin1" | "binary" | "hex";

export interface KillOptions {
    
    readonly killSignal?: Signal | undefined;
    
    readonly forceKillAfter?: Duration.Input | undefined;
}

export interface StdinConfig {
    
    readonly stream: CommandInput;
    
    readonly endOnDone?: boolean | undefined;
    
    readonly encoding?: Encoding | undefined;
}

export interface StdoutConfig {
    
    readonly stream?: CommandOutput | undefined;
}

export interface StderrConfig {
    
    readonly stream?: CommandOutput | undefined;
}

export type AdditionalFdConfig = number | {
    
    readonly type: "input";
    
    readonly stream?: Stream.Stream<Uint8Array, PlatformError.PlatformError> | undefined;
} | {
    
    readonly type: "output";
    
    readonly sink?: Sink.Sink<Uint8Array, Uint8Array, never, PlatformError.PlatformError> | undefined;
} | {
    
    readonly type: "duplex";
    
    readonly stream?: Stream.Stream<Uint8Array, PlatformError.PlatformError> | undefined;
    
    readonly sink?: Sink.Sink<Uint8Array, Uint8Array, never, PlatformError.PlatformError> | undefined;
};

export interface CommandOptions extends KillOptions {
    
    readonly cwd?: string | undefined;
    
    readonly env?: Record<string, string | Redacted.Redacted<string> | undefined> | undefined;
    
    readonly extendEnv?: boolean | undefined;
    
    readonly shell?: boolean | string | undefined;
    
    readonly detached?: boolean | undefined;
    
    readonly windowsHide?: boolean | undefined;
    
    readonly stdin?: CommandInput | StdinConfig | undefined;
    
    readonly stdout?: CommandOutput | StdoutConfig | undefined;
    
    readonly stderr?: CommandOutput | StderrConfig | undefined;
    
    readonly additionalFds?: Record<`fd${number}`, AdditionalFdConfig> | undefined;
}

export declare const isCommand: (u: unknown) => u is Command;

export declare const isStandardCommand: (command: Command) => command is StandardCommand;

export declare const isPipedCommand: (command: Command) => command is PipedCommand;

export declare const make: {
    
    (command: string, options?: CommandOptions): StandardCommand;
    
    (command: string, args: ReadonlyArray<CommandLine.Word>, options?: CommandOptions): StandardCommand;
    
    (options: CommandOptions): (templates: TemplateStringsArray, ...expressions: ReadonlyArray<CommandLine.TemplateExpression>) => StandardCommand;
    
    (templates: TemplateStringsArray, ...expressions: ReadonlyArray<CommandLine.TemplateExpression>): StandardCommand;
};

export declare const pipeTo: {
    
    (that: Command, options?: PipeOptions): (self: Command) => PipedCommand;
    
    (self: Command, that: Command, options?: PipeOptions): PipedCommand;
};

export declare const prefix: {
    
    (command: string, args?: ReadonlyArray<CommandLine.Word>): (self: Command) => Command;
    
    (templates: TemplateStringsArray, ...expressions: ReadonlyArray<CommandLine.TemplateExpression>): (self: Command) => Command;
    
    (self: Command, command: string, args?: ReadonlyArray<CommandLine.Word>): Command;
};

export declare const setCwd: {
    
    (cwd: string): (self: Command) => Command;
    
    (self: Command, cwd: string): Command;
};

export declare const setEnv: {
    
    (env: Record<string, string | Redacted.Redacted<string>>): (self: Command) => Command;
    
    (self: Command, env: Record<string, string | Redacted.Redacted<string>>): Command;
};

export declare const parseFdName: (name: string) => number | undefined;

export declare const fdName: (fd: number) => string;
