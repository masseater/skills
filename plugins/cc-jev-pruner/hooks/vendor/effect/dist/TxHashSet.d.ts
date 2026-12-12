
import * as Effect from "./Effect.js";
import * as HashSet from "./HashSet.js";
import type { Inspectable } from "./Inspectable.js";
import type { Pipeable } from "./Pipeable.js";
import { type Predicate, type Refinement } from "./Predicate.js";
import * as TxRef from "./TxRef.js";
import type { NoInfer } from "./Types.js";
declare const TypeId = "~effect/TxHashSet";

export interface TxHashSet<in out V> extends Inspectable, Pipeable {
    readonly [TypeId]: typeof TypeId;
    readonly ref: TxRef.TxRef<HashSet.HashSet<V>>;
}

export declare namespace TxHashSet {
    
    type Value<T> = T extends TxHashSet<infer V> ? V : never;
}

export declare const empty: <V = never>() => Effect.Effect<TxHashSet<V>>;

export declare const make: <Values extends ReadonlyArray<any>>(...values: Values) => Effect.Effect<TxHashSet<Values[number]>>;

export declare const fromIterable: <V>(values: Iterable<V>) => Effect.Effect<TxHashSet<V>>;

export declare const fromHashSet: <V>(hashSet: HashSet.HashSet<V>) => Effect.Effect<TxHashSet<V>>;

export declare const isTxHashSet: (u: unknown) => u is TxHashSet<unknown>;

export declare const add: {
    
    <V>(value: V): (self: TxHashSet<V>) => Effect.Effect<void>;
    
    <V>(self: TxHashSet<V>, value: V): Effect.Effect<void>;
};

export declare const remove: {
    
    <V>(value: V): (self: TxHashSet<V>) => Effect.Effect<boolean>;
    
    <V>(self: TxHashSet<V>, value: V): Effect.Effect<boolean>;
};

export declare const has: {
    
    <V>(value: V): (self: TxHashSet<V>) => Effect.Effect<boolean>;
    
    <V>(self: TxHashSet<V>, value: V): Effect.Effect<boolean>;
};

export declare const size: <V>(self: TxHashSet<V>) => Effect.Effect<number>;

export declare const isEmpty: <V>(self: TxHashSet<V>) => Effect.Effect<boolean>;

export declare const isNonEmpty: <V>(self: TxHashSet<V>) => Effect.Effect<boolean>;

export declare const clear: <V>(self: TxHashSet<V>) => Effect.Effect<void>;

export declare const union: {
    
    <V1>(that: TxHashSet<V1>): <V0>(self: TxHashSet<V0>) => Effect.Effect<TxHashSet<V1 | V0>>;
    
    <V0, V1>(self: TxHashSet<V0>, that: TxHashSet<V1>): Effect.Effect<TxHashSet<V0 | V1>>;
};

export declare const intersection: {
    
    <V1>(that: TxHashSet<V1>): <V0>(self: TxHashSet<V0>) => Effect.Effect<TxHashSet<V1 & V0>>;
    
    <V0, V1>(self: TxHashSet<V0>, that: TxHashSet<V1>): Effect.Effect<TxHashSet<V0 & V1>>;
};

export declare const difference: {
    
    <V1>(that: TxHashSet<V1>): <V0>(self: TxHashSet<V0>) => Effect.Effect<TxHashSet<V0>>;
    
    <V0, V1>(self: TxHashSet<V0>, that: TxHashSet<V1>): Effect.Effect<TxHashSet<V0>>;
};

export declare const isSubset: {
    
    <V1>(that: TxHashSet<V1>): <V0>(self: TxHashSet<V0>) => Effect.Effect<boolean>;
    
    <V0, V1>(self: TxHashSet<V0>, that: TxHashSet<V1>): Effect.Effect<boolean>;
};

export declare const some: {
    
    <V>(predicate: Predicate<V>): (self: TxHashSet<V>) => Effect.Effect<boolean>;
    
    <V>(self: TxHashSet<V>, predicate: Predicate<V>): Effect.Effect<boolean>;
};

export declare const every: {
    
    <V>(predicate: Predicate<V>): (self: TxHashSet<V>) => Effect.Effect<boolean>;
    
    <V>(self: TxHashSet<V>, predicate: Predicate<V>): Effect.Effect<boolean>;
};

export declare const map: {
    
    <V, U>(f: (value: V) => U): (self: TxHashSet<V>) => Effect.Effect<TxHashSet<U>>;
    
    <V, U>(self: TxHashSet<V>, f: (value: V) => U): Effect.Effect<TxHashSet<U>>;
};

export declare const filter: {
    
    <V, U extends V>(refinement: Refinement<NoInfer<V>, U>): (self: TxHashSet<V>) => Effect.Effect<TxHashSet<U>>;
    
    <V>(predicate: Predicate<NoInfer<V>>): (self: TxHashSet<V>) => Effect.Effect<TxHashSet<V>>;
    
    <V, U extends V>(self: TxHashSet<V>, refinement: Refinement<V, U>): Effect.Effect<TxHashSet<U>>;
    
    <V>(self: TxHashSet<V>, predicate: Predicate<V>): Effect.Effect<TxHashSet<V>>;
};

export declare const reduce: {
    
    <V, U>(zero: U, f: (accumulator: U, value: V) => U): (self: TxHashSet<V>) => Effect.Effect<U>;
    
    <V, U>(self: TxHashSet<V>, zero: U, f: (accumulator: U, value: V) => U): Effect.Effect<U>;
};

export declare const toHashSet: <V>(self: TxHashSet<V>) => Effect.Effect<HashSet.HashSet<V>>;
export {};
