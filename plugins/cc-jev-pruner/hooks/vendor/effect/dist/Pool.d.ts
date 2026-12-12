import * as Duration from "./Duration.js";
import * as Effect from "./Effect.js";
import type * as Exit from "./Exit.js";
import { type Pipeable } from "./Pipeable.js";
import * as Scope from "./Scope.js";
import * as Semaphore from "./Semaphore.js";
declare const TypeId = "~effect/Pool";

export interface Pool<in out A, in out E = never> extends Pipeable {
    readonly [TypeId]: typeof TypeId;
    readonly config: Config<A, E>;
    readonly state: State<A, E>;
}

export interface Config<A, E> {
    readonly acquire: Effect.Effect<A, E, Scope.Scope>;
    readonly concurrency: number;
    readonly isFixed: boolean;
    readonly minSize: number;
    readonly maxSize: number;
    readonly strategy: Strategy<A, E>;
    readonly targetUtilization: number;
}

export interface Stats {
    readonly idle: number;
    readonly used: number;
    readonly acquiring: number;
    readonly pending: number;
    readonly min: number;
    readonly max: number;
}

export interface State<A, E> {
    readonly scope: Scope.Scope;
    isShuttingDown: boolean;
    usage: number;
    readonly resizeSemaphore: Semaphore.Semaphore;
    readonly items: Set<PoolItem<A, E>>;
    availableHead: PoolItem<A, E> | undefined;
    availableTail: PoolItem<A, E> | undefined;
    readonly invalidated: Set<PoolItem<A, E>>;
    readonly waiters: Set<(failure?: Exit.Failure<A, E>) => void>;
}

export interface PoolItem<A, E> {
    readonly exit: Exit.Exit<A, E>;
    finalizer: Effect.Effect<void>;
    refCount: number;
    
    idleSince: number;
    disableReclaim: boolean;
    isAvailable: boolean;
    availablePrevious: PoolItem<A, E> | undefined;
    availableNext: PoolItem<A, E> | undefined;
    release: (exit: Exit.Exit<any, any>) => Effect.Effect<void>;
}

export interface Strategy<A, E> {
    readonly run: (pool: Pool<A, E>) => Effect.Effect<void>;
    readonly onAcquire: (item: PoolItem<A, E>) => Effect.Effect<void>;
    readonly reclaim: (pool: Pool<A, E>) => Effect.Effect<PoolItem<A, E> | undefined>;
}

export declare const isPool: (u: unknown) => u is Pool<unknown, unknown>;

export declare const make: <A, E, R>(options: {
    readonly acquire: Effect.Effect<A, E, R>;
    readonly size: number;
    readonly concurrency?: number | undefined;
    readonly targetUtilization?: number | undefined;
}) => Effect.Effect<Pool<A, E>, never, R | Scope.Scope>;

export declare const makeWithTTL: <A, E, R>(options: {
    readonly acquire: Effect.Effect<A, E, R>;
    readonly min: number;
    readonly max: number;
    readonly concurrency?: number | undefined;
    readonly targetUtilization?: number | undefined;
    readonly timeToLive: Duration.Input;
    readonly timeToLiveStrategy?: "creation" | "usage" | undefined;
}) => Effect.Effect<Pool<A, E>, never, R | Scope.Scope>;

export declare const makeWithStrategy: <A, E, R>(options: {
    readonly acquire: Effect.Effect<A, E, R>;
    readonly min: number;
    readonly max: number;
    readonly concurrency?: number | undefined;
    readonly targetUtilization?: number | undefined;
    readonly strategy: Strategy<A, E>;
}) => Effect.Effect<Pool<A, E>, never, Scope.Scope | R>;

export declare const get: <A, E>(self: Pool<A, E>) => Effect.Effect<A, E, Scope.Scope>;

export declare const use: {
    
    <A, B, E2, R2>(f: (item: A) => Effect.Effect<B, E2, R2>): <E>(self: Pool<A, E>) => Effect.Effect<B, E | E2, R2>;
    
    <A, E, B, E2, R2>(self: Pool<A, E>, f: (item: A) => Effect.Effect<B, E2, R2>): Effect.Effect<B, E | E2, R2>;
};

export declare const invalidate: {
    
    <A>(item: A): <E>(self: Pool<A, E>) => Effect.Effect<void>;
    
    <A, E>(self: Pool<A, E>, item: A): Effect.Effect<void>;
};

export declare const reserve: {
    
    <A>(item: A): <E>(self: Pool<A, E>) => Effect.Effect<void, never, Scope.Scope>;
    
    <A, E>(self: Pool<A, E>, item: A): Effect.Effect<void, never, Scope.Scope>;
};

export declare const stats: <A, E>(self: Pool<A, E>) => Effect.Effect<Stats>;
export {};
