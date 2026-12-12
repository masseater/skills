
import * as Combiner from "./Combiner.js";
import type { LazyArg } from "./Function.js";
import * as Reducer from "./Reducer.js";

export declare const map: {
    
    <A, B>(f: (a: A) => B): (self: A | undefined) => B | undefined;
    
    <A, B>(self: A | undefined, f: (a: A) => B): B | undefined;
};

export declare const match: {
    
    <B, A, C = B>(options: {
        readonly onUndefined: LazyArg<B>;
        readonly onDefined: (a: A) => C;
    }): (self: A | undefined) => B | C;
    
    <A, B, C = B>(self: A | undefined, options: {
        readonly onUndefined: LazyArg<B>;
        readonly onDefined: (a: A) => C;
    }): B | C;
};

export declare const getOrThrowWith: {
    
    (onUndefined: () => unknown): <A>(self: A | undefined) => A;
    
    <A>(self: A | undefined, onUndefined: () => unknown): A;
};

export declare const getOrThrow: <A>(self: A | undefined) => A;

export declare const liftThrowable: <A extends ReadonlyArray<unknown>, B>(f: (...a: A) => B) => (...a: A) => B | undefined;

export declare function makeReducer<A>(combiner: Combiner.Combiner<A>): Reducer.Reducer<A | undefined>;

export declare function makeCombinerFailFast<A>(combiner: Combiner.Combiner<A>): Combiner.Combiner<A | undefined>;

export declare function makeReducerFailFast<A>(reducer: Reducer.Reducer<A>): Reducer.Reducer<A | undefined>;
