
import * as Effect from "./Effect.js";
import type { Inspectable } from "./Inspectable.js";
import type { Pipeable } from "./Pipeable.js";
import type * as Scope from "./Scope.js";
import * as TxRef from "./TxRef.js";
declare const TypeId = "~effect/TxSemaphore";

export interface TxSemaphore extends Inspectable, Pipeable {
    readonly [TypeId]: typeof TypeId;
    readonly permitsRef: TxRef.TxRef<number>;
    readonly capacity: number;
}

export declare const make: (permits: number) => Effect.Effect<TxSemaphore>;

export declare const available: (self: TxSemaphore) => Effect.Effect<number>;

export declare const capacity: (self: TxSemaphore) => Effect.Effect<number>;

export declare const acquire: (self: TxSemaphore) => Effect.Effect<void>;

export declare const acquireN: {
    
    (n: number): (self: TxSemaphore) => Effect.Effect<void>;
    
    (self: TxSemaphore, n: number): Effect.Effect<void>;
};

export declare const tryAcquire: (self: TxSemaphore) => Effect.Effect<boolean>;

export declare const tryAcquireN: {
    
    (n: number): (self: TxSemaphore) => Effect.Effect<boolean>;
    
    (self: TxSemaphore, n: number): Effect.Effect<boolean>;
};

export declare const release: (self: TxSemaphore) => Effect.Effect<void>;

export declare const releaseN: {
    
    (n: number): (self: TxSemaphore) => Effect.Effect<void>;
    
    (self: TxSemaphore, n: number): Effect.Effect<void>;
};

export declare const withPermit: {
    
    (self: TxSemaphore): <A, E, R>(effect: Effect.Effect<A, E, R>) => Effect.Effect<A, E, R>;
    
    <A, E, R>(self: TxSemaphore, effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R>;
};

export declare const withPermits: {
    
    (self: TxSemaphore, n: number): <A, E, R>(effect: Effect.Effect<A, E, R>) => Effect.Effect<A, E, R>;
    
    <A, E, R>(self: TxSemaphore, n: number, effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R>;
};

export declare const withPermitScoped: (self: TxSemaphore) => Effect.Effect<void, never, Scope.Scope>;

export declare const isTxSemaphore: (u: unknown) => u is TxSemaphore;
export {};
