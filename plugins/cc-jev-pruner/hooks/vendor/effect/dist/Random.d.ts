
import type * as Arr from "./Array.js";
import * as Cause from "./Cause.js";
import type * as Context from "./Context.js";
import * as Effect from "./Effect.js";
import type * as NonEmptyIterable from "./NonEmptyIterable.js";

export interface Random {
    
    nextIntUnsafe(): number;
    
    nextDoubleUnsafe(): number;
}

export declare const Random: Context.Reference<Random>;

export declare const next: Effect.Effect<number>;

export declare const nextBoolean: Effect.Effect<boolean>;

export declare const nextInt: Effect.Effect<number>;

export declare const nextBetween: (min: number, max: number) => Effect.Effect<number>;

export declare const nextIntBetween: (min: number, max: number, options?: {
    readonly halfOpen?: boolean;
}) => Effect.Effect<number>;

export declare const shuffle: <A>(elements: Iterable<A>) => Effect.Effect<Array<A>>;

export declare const choice: <Self extends Iterable<unknown>>(elements: Self) => Self extends NonEmptyIterable.NonEmptyIterable<infer A> ? Effect.Effect<A> : Self extends Arr.NonEmptyReadonlyArray<infer A> ? Effect.Effect<A> : Self extends Iterable<infer A> ? Effect.Effect<A, Cause.NoSuchElementError> : never;

export declare const withSeed: {
    
    (seed: string | number): <A, E, R>(self: Effect.Effect<A, E, R>) => Effect.Effect<A, E, R>;
    
    <A, E, R>(self: Effect.Effect<A, E, R>, seed: string | number): Effect.Effect<A, E, R>;
};
