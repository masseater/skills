
import type * as Combiner from "./Combiner.js";
import type * as Equivalence from "./Equivalence.js";
import * as Optic from "./Optic.js";
import type * as Order from "./Order.js";
import type * as Reducer from "./Reducer.js";
declare const TypeId = "~effect/Newtype";

export interface Newtype<in out Key extends string, out Carrier> {
    readonly [TypeId]: {
        readonly key: Key;
        readonly carrier: Carrier;
    };
}

export declare namespace Newtype {
    
    type Any = Newtype<any, unknown>;
    
    type Key<N extends Any> = N extends Newtype<infer Key, unknown> ? Key : never;
    
    type Carrier<N extends Any> = N extends Newtype<infer _Key, infer Carrier> ? Carrier : never;
}

export declare const value: <N extends Newtype.Any>(newtype: N) => Newtype.Carrier<N>;

export declare function makeIso<N extends Newtype.Any>(): Optic.Iso<N, Newtype.Carrier<N>>;

export declare const makeEquivalence: <N extends Newtype.Any>(equivalence: Equivalence.Equivalence<Newtype.Carrier<N>>) => Equivalence.Equivalence<N>;

export declare const makeOrder: <N extends Newtype.Any>(order: Order.Order<Newtype.Carrier<N>>) => Order.Order<N>;

export declare const makeCombiner: <N extends Newtype.Any>(combiner: Combiner.Combiner<Newtype.Carrier<N>>) => Combiner.Combiner<N>;

export declare const makeReducer: <N extends Newtype.Any>(reducer: Reducer.Reducer<Newtype.Carrier<N>>) => Reducer.Reducer<N>;
export {};
