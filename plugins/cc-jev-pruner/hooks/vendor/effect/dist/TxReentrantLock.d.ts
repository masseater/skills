
import * as Effect from "./Effect.js";
import type { Inspectable } from "./Inspectable.js";
import type { Pipeable } from "./Pipeable.js";
import type * as Scope from "./Scope.js";
declare const TypeId = "~effect/TxReentrantLock";

export interface TxReentrantLock extends Inspectable, Pipeable {
    readonly [TypeId]: typeof TypeId;
}

export declare const make: () => Effect.Effect<TxReentrantLock>;

export declare const acquireRead: (self: TxReentrantLock) => Effect.Effect<number>;

export declare const acquireWrite: (self: TxReentrantLock) => Effect.Effect<number>;

export declare const releaseRead: (self: TxReentrantLock) => Effect.Effect<number>;

export declare const releaseWrite: (self: TxReentrantLock) => Effect.Effect<number>;

export declare const readLock: (self: TxReentrantLock) => Effect.Effect<number, never, Scope.Scope>;

export declare const writeLock: (self: TxReentrantLock) => Effect.Effect<number, never, Scope.Scope>;

export declare const withReadLock: {
    
    <A, E, R>(effect: Effect.Effect<A, E, R>): (self: TxReentrantLock) => Effect.Effect<A, E, R>;
    
    <A, E, R>(self: TxReentrantLock, effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R>;
};

export declare const withWriteLock: {
    
    <A, E, R>(effect: Effect.Effect<A, E, R>): (self: TxReentrantLock) => Effect.Effect<A, E, R>;
    
    <A, E, R>(self: TxReentrantLock, effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R>;
};

export declare const withLock: {
    
    <A, E, R>(effect: Effect.Effect<A, E, R>): (self: TxReentrantLock) => Effect.Effect<A, E, R>;
    
    <A, E, R>(self: TxReentrantLock, effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R>;
};

export declare const readLocks: (self: TxReentrantLock) => Effect.Effect<number>;

export declare const writeLocks: (self: TxReentrantLock) => Effect.Effect<number>;

export declare const locked: (self: TxReentrantLock) => Effect.Effect<boolean>;

export declare const readLocked: (self: TxReentrantLock) => Effect.Effect<boolean>;

export declare const writeLocked: (self: TxReentrantLock) => Effect.Effect<boolean>;

export declare const isTxReentrantLock: (u: unknown) => u is TxReentrantLock;
export {};
