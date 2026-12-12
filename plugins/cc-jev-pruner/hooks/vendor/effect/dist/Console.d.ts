
import type * as Context from "./Context.js";
import type * as Effect from "./Effect.js";
import type { Scope } from "./Scope.js";

export interface Console {
    assert(condition: boolean, ...args: ReadonlyArray<any>): void;
    clear(): void;
    count(label?: string): void;
    countReset(label?: string): void;
    debug(...args: ReadonlyArray<any>): void;
    dir(item: any, options?: any): void;
    dirxml(...args: ReadonlyArray<any>): void;
    error(...args: ReadonlyArray<any>): void;
    group(...args: ReadonlyArray<any>): void;
    groupCollapsed(...args: ReadonlyArray<any>): void;
    groupEnd(): void;
    info(...args: ReadonlyArray<any>): void;
    log(...args: ReadonlyArray<any>): void;
    table(tabularData: any, properties?: ReadonlyArray<string>): void;
    time(label?: string): void;
    timeEnd(label?: string): void;
    timeLog(label?: string, ...args: ReadonlyArray<any>): void;
    trace(...args: ReadonlyArray<any>): void;
    warn(...args: ReadonlyArray<any>): void;
}

export declare const Console: Context.Reference<Console>;

export declare const consoleWith: <A, E, R>(f: (console: Console) => Effect.Effect<A, E, R>) => Effect.Effect<A, E, R>;

export declare const assert: (condition: boolean, ...args: ReadonlyArray<any>) => Effect.Effect<void>;

export declare const clear: Effect.Effect<void>;

export declare const count: (label?: string) => Effect.Effect<void>;

export declare const countReset: (label?: string) => Effect.Effect<void>;

export declare const debug: (...args: ReadonlyArray<any>) => Effect.Effect<void>;

export declare const dir: (item: any, options?: any) => Effect.Effect<void>;

export declare const dirxml: (...args: ReadonlyArray<any>) => Effect.Effect<void>;

export declare const error: (...args: ReadonlyArray<any>) => Effect.Effect<void>;

export declare const group: (options?: {
    label?: string | undefined;
    collapsed?: boolean | undefined;
} | undefined) => Effect.Effect<void, never, Scope>;

export declare const info: (...args: ReadonlyArray<any>) => Effect.Effect<void>;

export declare const log: (...args: ReadonlyArray<any>) => Effect.Effect<void>;

export declare const table: (tabularData: any, properties?: ReadonlyArray<string>) => Effect.Effect<void>;

export declare const time: (label?: string | undefined) => Effect.Effect<void, never, Scope>;

export declare const timeLog: (label?: string, ...args: ReadonlyArray<any>) => Effect.Effect<void>;

export declare const trace: (...args: ReadonlyArray<any>) => Effect.Effect<void>;

export declare const warn: (...args: ReadonlyArray<any>) => Effect.Effect<void>;

export declare const withGroup: ((options?: {
    readonly label?: string | undefined;
    readonly collapsed?: boolean | undefined;
}) => <A, E, R>(self: Effect.Effect<A, E, R>) => Effect.Effect<A, E, R>) & (<A, E, R>(self: Effect.Effect<A, E, R>, options?: {
    readonly label?: string | undefined;
    readonly collapsed?: boolean | undefined;
}) => Effect.Effect<A, E, R>);

export declare const withTime: ((label?: string) => <A, E, R>(self: Effect.Effect<A, E, R>) => Effect.Effect<A, E, R>) & (<A, E, R>(self: Effect.Effect<A, E, R>, label?: string) => Effect.Effect<A, E, R>);
