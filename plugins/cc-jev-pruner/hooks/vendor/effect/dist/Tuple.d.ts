
import * as Combiner from "./Combiner.js";
import * as Equivalence from "./Equivalence.js";
import * as order from "./Order.js";
import * as Reducer from "./Reducer.js";
import type { Apply, Lambda } from "./Struct.js";

export declare const make: <const Elements extends ReadonlyArray<unknown>>(...elements: [...Elements]) => [...Elements];
type Indices<T extends ReadonlyArray<unknown>> = Exclude<Partial<T>["length"], T["length"]>;

export declare const get: {
    
    <const T extends ReadonlyArray<unknown>, I extends Indices<T> & keyof T>(index: I): (self: T) => T[I];
    
    <const T extends ReadonlyArray<unknown>, I extends Indices<T> & keyof T>(self: T, index: I): T[I];
};
type _BuildTuple<T extends ReadonlyArray<unknown>, K, Acc extends ReadonlyArray<unknown> = [], I extends ReadonlyArray<unknown> = []> = I["length"] extends T["length"] ? Acc : _BuildTuple<T, K, I["length"] extends K ? [...Acc, T[I["length"]]] : Acc, [
    ...I,
    unknown
]>;
type PickTuple<T extends ReadonlyArray<unknown>, I extends ReadonlyArray<Indices<T>>> = {
    -readonly [K in keyof I]: T[I[K] & keyof T];
};

export declare const pick: {
    
    <const T extends ReadonlyArray<unknown>, const I extends ReadonlyArray<Indices<T>>>(indices: I): (self: T) => PickTuple<T, I>;
    
    <const T extends ReadonlyArray<unknown>, const I extends ReadonlyArray<Indices<T>>>(self: T, indices: I): PickTuple<T, I>;
};
type OmitTuple<T extends ReadonlyArray<unknown>, K> = _BuildTuple<T, Exclude<Indices<T>, K>>;

export declare const omit: {
    
    <const T extends ReadonlyArray<unknown>, const I extends ReadonlyArray<Indices<T>>>(indices: I): (self: T) => OmitTuple<T, I[number]>;
    
    <const T extends ReadonlyArray<unknown>, const I extends ReadonlyArray<Indices<T>>>(self: T, indices: I): OmitTuple<T, I[number]>;
};

export declare const appendElement: {
    
    <const E>(element: E): <const T extends ReadonlyArray<unknown>>(self: T) => [...T, E];
    
    <const T extends ReadonlyArray<unknown>, const E>(self: T, element: E): [...T, E];
};

export declare const appendElements: {
    
    <const T2 extends ReadonlyArray<unknown>>(that: T2): <const T1 extends ReadonlyArray<unknown>>(self: T1) => [...T1, ...T2];
    
    <const T1 extends ReadonlyArray<unknown>, const T2 extends ReadonlyArray<unknown>>(self: T1, that: T2): [...T1, ...T2];
};
type Evolver<T> = {
    readonly [I in keyof T]?: ((a: T[I]) => unknown) | undefined;
};
type EvolveElement<A, F> = F extends (...a: any) => infer R ? R : A;
type Evolved<T, E> = {
    [I in keyof T]: I extends keyof E ? EvolveElement<T[I], E[I]> : T[I];
};

export declare const evolve: {
    
    <const T extends ReadonlyArray<unknown>, const E extends Evolver<T>>(evolver: E): (self: T) => Evolved<T, E>;
    
    <const T extends ReadonlyArray<unknown>, const E extends Evolver<T>>(self: T, evolver: E): Evolved<T, E>;
};

export declare const renameIndices: {
    
    <const T extends ReadonlyArray<unknown>, const M extends {
        readonly [I in keyof T]?: `${keyof T & string}`;
    }>(mapping: M): (self: T) => {
        [I in keyof T]: I extends keyof M ? M[I] extends keyof T ? T[M[I]] : T[I] : T[I];
    };
    
    <const T extends ReadonlyArray<unknown>, const M extends {
        readonly [I in keyof T]?: `${keyof T & string}`;
    }>(self: T, mapping: M): {
        [I in keyof T]: I extends keyof M ? M[I] extends keyof T ? T[M[I]] : T[I] : T[I];
    };
};

export declare const map: {
    
    <L extends Lambda>(lambda: L): <const T extends ReadonlyArray<unknown>>(self: T) => {
        [K in keyof T]: Apply<L, T[K]>;
    };
    
    <const T extends ReadonlyArray<unknown>, L extends Lambda>(self: T, lambda: L): {
        [K in keyof T]: Apply<L, T[K]>;
    };
};

export declare const mapPick: {
    
    <const T extends ReadonlyArray<unknown>, const I extends ReadonlyArray<Indices<T>>, L extends Lambda>(indices: I, lambda: L): (self: T) => {
        [K in keyof T]: K extends `${I[number]}` ? Apply<L, T[K]> : T[K];
    };
    
    <const T extends ReadonlyArray<unknown>, const I extends ReadonlyArray<Indices<T>>, L extends Lambda>(self: T, indices: I, lambda: L): {
        [K in keyof T]: K extends `${I[number]}` ? Apply<L, T[K]> : T[K];
    };
};

export declare const mapOmit: {
    
    <const T extends ReadonlyArray<unknown>, const I extends ReadonlyArray<Indices<T>>, L extends Lambda>(indices: I, lambda: L): (self: T) => {
        [K in keyof T]: K extends `${I[number]}` ? T[K] : Apply<L, T[K]>;
    };
    
    <const T extends ReadonlyArray<unknown>, const I extends ReadonlyArray<Indices<T>>, L extends Lambda>(self: T, indices: I, lambda: L): {
        [K in keyof T]: K extends `${I[number]}` ? T[K] : Apply<L, T[K]>;
    };
};

export declare const makeEquivalence: typeof Equivalence.Tuple;

export declare const makeOrder: typeof order.Tuple;
export { 

isTupleOf, 

isTupleOfAtLeast } from "./Predicate.js";

export declare function makeCombiner<A extends ReadonlyArray<unknown>>(combiners: {
    readonly [K in keyof A]: Combiner.Combiner<A[K]>;
}): Combiner.Combiner<A>;

export declare function makeReducer<A extends ReadonlyArray<unknown>>(reducers: {
    readonly [K in keyof A]: Reducer.Reducer<A[K]>;
}): Reducer.Reducer<A>;
