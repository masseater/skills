import * as Context from "./Context.js";
import * as Effect from "./Effect.js";
import * as Exit from "./Exit.js";
import type * as Fiber from "./Fiber.js";

export interface Teardown {
    <E, A>(exit: Exit.Exit<E, A>, onExit: (code: number) => void): void;
}
declare const InterruptExitCode_base: Context.ServiceClass<InterruptExitCode, "effect/Runtime/InterruptExitCode", number>;

export declare class InterruptExitCode extends InterruptExitCode_base {
}

export declare const defaultTeardown: Teardown;

export declare const makeRunMain: (f: <E, A>(options: {
    readonly fiber: Fiber.Fiber<A, E>;
    readonly teardown: Teardown;
}) => void) => {
    (options?: {
        readonly disableErrorReporting?: boolean | undefined;
        readonly teardown?: Teardown | undefined;
    }): <E, A>(effect: Effect.Effect<A, E>) => void;
    <E, A>(effect: Effect.Effect<A, E>, options?: {
        readonly disableErrorReporting?: boolean | undefined;
        readonly teardown?: Teardown | undefined;
    }): void;
};
declare global {
    interface Error {
        readonly [errorExitCode]?: number;
        readonly [errorReported]?: boolean;
    }
}

export type errorExitCode = "~effect/Runtime/errorExitCode";

export declare const errorExitCode: errorExitCode;

export declare const getErrorExitCode: (u: unknown) => number;

export type errorReported = "~effect/Runtime/errorReported";

export declare const errorReported: errorReported;

export declare const getErrorReported: (u: unknown) => boolean;
export {};
