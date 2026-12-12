
import * as Cause from "./Cause.js";
import * as Duration from "./Duration.js";
import * as Effect from "./Effect.js";
import type * as Fiber from "./Fiber.js";
import type * as Inspectable from "./Inspectable.js";
import type { Pipeable } from "./Pipeable.js";
import type * as Scope from "./Scope.js";
import type * as Supervisor from "./Supervisor.js";
declare const TypeId = "~effect/FiberDiagnostics";

export interface FiberDiagnostics extends Supervisor.Supervisor, Pipeable, Inspectable.Inspectable {
    readonly [TypeId]: typeof TypeId;
}

export type FiberState = Running | Blocked | Pending;

export interface Running {
    readonly _tag: "Running";
    readonly fiber: Fiber.Fiber<unknown, unknown>;
    readonly parent: Fiber.Fiber<unknown, unknown> | undefined;
}

export interface Blocked {
    readonly _tag: "Blocked";
    readonly fiber: Fiber.Fiber<unknown, unknown>;
    readonly parent: Fiber.Fiber<unknown, unknown> | undefined;
    readonly blockedOn: object;
}

export interface Pending {
    readonly _tag: "Pending";
    readonly fiber: Fiber.Fiber<unknown, unknown>;
    readonly parent: Fiber.Fiber<unknown, unknown> | undefined;
}

export interface Stats {
    readonly started: number;
    readonly changes: number;
    readonly running: number;
    readonly blocked: number;
    readonly pending: number;
}

export interface UnjoinedDefect {
    readonly fiberId: number;
    readonly cause: Cause.Cause<unknown>;
}

export declare const isFiberDiagnostics: (u: unknown) => u is FiberDiagnostics;

export declare const makeUnsafe: () => FiberDiagnostics;

export declare const make: () => Effect.Effect<FiberDiagnostics>;

export declare const snapshotUnsafe: (self: FiberDiagnostics) => ReadonlyArray<FiberState>;

export declare const snapshot: (self: FiberDiagnostics) => Effect.Effect<ReadonlyArray<FiberState>>;

export declare const statsUnsafe: (self: FiberDiagnostics) => Stats;

export declare const stats: (self: FiberDiagnostics) => Effect.Effect<Stats>;

export declare const unjoinedDefectsUnsafe: {
    
    (options?: {
        readonly except?: Cause.Cause<unknown> | undefined;
    }): (self: FiberDiagnostics) => ReadonlyArray<UnjoinedDefect>;
    
    (self: FiberDiagnostics, options?: {
        readonly except?: Cause.Cause<unknown> | undefined;
    }): ReadonlyArray<UnjoinedDefect>;
};

export declare const unjoinedDefects: {
    
    (options?: {
        readonly except?: Cause.Cause<unknown> | undefined;
    }): (self: FiberDiagnostics) => Effect.Effect<ReadonlyArray<UnjoinedDefect>>;
    
    (self: FiberDiagnostics, options?: {
        readonly except?: Cause.Cause<unknown> | undefined;
    }): Effect.Effect<ReadonlyArray<UnjoinedDefect>>;
};

export declare const settle: (self: FiberDiagnostics) => Effect.Effect<void>;

export declare const watch: {
    
    (options: {
        readonly quietFor: Duration.Input;
        readonly onStall: (snapshot: ReadonlyArray<FiberState>) => void;
    }): (self: FiberDiagnostics) => Effect.Effect<void, never, Scope.Scope>;
    
    (self: FiberDiagnostics, options: {
        readonly quietFor: Duration.Input;
        readonly onStall: (snapshot: ReadonlyArray<FiberState>) => void;
    }): Effect.Effect<void, never, Scope.Scope>;
};
export {};
