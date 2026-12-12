
import * as Chunk from "./Chunk.js";
import * as Effect from "./Effect.js";
import type { Inspectable } from "./Inspectable.js";
import type { Pipeable } from "./Pipeable.js";
import * as TxRef from "./TxRef.js";
import type { NoInfer } from "./Types.js";
declare const TypeId = "~effect/TxChunk";

export interface TxChunk<in out A> extends Inspectable, Pipeable {
    readonly [TypeId]: typeof TypeId;
    readonly ref: TxRef.TxRef<Chunk.Chunk<A>>;
}

export declare const make: <A>(initial: Chunk.Chunk<A>) => Effect.Effect<TxChunk<A>>;

export declare const empty: <A = never>() => Effect.Effect<TxChunk<A>>;

export declare const fromIterable: <A>(iterable: Iterable<A>) => Effect.Effect<TxChunk<A>>;

export declare const makeUnsafe: <A>(ref: TxRef.TxRef<Chunk.Chunk<A>>) => TxChunk<A>;

export declare const isTxChunk: (u: unknown) => u is TxChunk<unknown>;

export declare const modify: {
    
    <A, R>(f: (current: Chunk.Chunk<NoInfer<A>>) => [returnValue: R, newValue: Chunk.Chunk<A>]): (self: TxChunk<A>) => Effect.Effect<R>;
    
    <A, R>(self: TxChunk<A>, f: (current: Chunk.Chunk<A>) => [returnValue: R, newValue: Chunk.Chunk<A>]): Effect.Effect<R>;
};

export declare const update: {
    
    <A>(f: (current: Chunk.Chunk<NoInfer<A>>) => Chunk.Chunk<A>): (self: TxChunk<A>) => Effect.Effect<void>;
    
    <A>(self: TxChunk<A>, f: (current: Chunk.Chunk<A>) => Chunk.Chunk<A>): Effect.Effect<void>;
};

export declare const get: <A>(self: TxChunk<A>) => Effect.Effect<Chunk.Chunk<A>>;

export declare const set: {
    
    <A>(chunk: Chunk.Chunk<A>): (self: TxChunk<A>) => Effect.Effect<void>;
    
    <A>(self: TxChunk<A>, chunk: Chunk.Chunk<A>): Effect.Effect<void>;
};

export declare const append: {
    
    <A>(element: A): (self: TxChunk<A>) => Effect.Effect<void>;
    
    <A>(self: TxChunk<A>, element: A): Effect.Effect<void>;
};

export declare const prepend: {
    
    <A>(element: A): (self: TxChunk<A>) => Effect.Effect<void>;
    
    <A>(self: TxChunk<A>, element: A): Effect.Effect<void>;
};

export declare const size: <A>(self: TxChunk<A>) => Effect.Effect<number>;

export declare const isEmpty: <A>(self: TxChunk<A>) => Effect.Effect<boolean>;

export declare const isNonEmpty: <A>(self: TxChunk<A>) => Effect.Effect<boolean>;

export declare const take: {
    
    (n: number): <A>(self: TxChunk<A>) => Effect.Effect<void>;
    
    <A>(self: TxChunk<A>, n: number): Effect.Effect<void>;
};

export declare const drop: {
    
    (n: number): <A>(self: TxChunk<A>) => Effect.Effect<void>;
    
    <A>(self: TxChunk<A>, n: number): Effect.Effect<void>;
};

export declare const slice: {
    
    (start: number, end: number): <A>(self: TxChunk<A>) => Effect.Effect<void>;
    
    <A>(self: TxChunk<A>, start: number, end: number): Effect.Effect<void>;
};

export declare const map: {
    
    <A>(f: (a: NoInfer<A>) => A): (self: TxChunk<A>) => Effect.Effect<void>;
    
    <A>(self: TxChunk<A>, f: (a: A) => A): Effect.Effect<void>;
};

export declare const filter: {
    
    <A, B extends A>(refinement: (a: A) => a is B): (self: TxChunk<A>) => Effect.Effect<void>;
    
    <A>(predicate: (a: A) => boolean): (self: TxChunk<A>) => Effect.Effect<void>;
    
    <A, B extends A>(self: TxChunk<A>, refinement: (a: A) => a is B): Effect.Effect<void>;
    
    <A>(self: TxChunk<A>, predicate: (a: A) => boolean): Effect.Effect<void>;
};

export declare const appendAll: {
    
    <A>(other: Chunk.Chunk<A>): (self: TxChunk<A>) => Effect.Effect<void>;
    
    <A>(self: TxChunk<A>, other: Chunk.Chunk<A>): Effect.Effect<void>;
};

export declare const prependAll: {
    
    <A>(other: Chunk.Chunk<A>): (self: TxChunk<A>) => Effect.Effect<void>;
    
    <A>(self: TxChunk<A>, other: Chunk.Chunk<A>): Effect.Effect<void>;
};

export declare const concat: {
    
    <A>(other: TxChunk<A>): (self: TxChunk<A>) => Effect.Effect<void>;
    
    <A>(self: TxChunk<A>, other: TxChunk<A>): Effect.Effect<void>;
};
export {};
