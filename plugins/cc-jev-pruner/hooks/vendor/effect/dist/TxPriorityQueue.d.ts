
import type { Chunk } from "./Chunk.js";
import * as Effect from "./Effect.js";
import type { Inspectable } from "./Inspectable.js";
import type { Option } from "./Option.js";
import type { Order } from "./Order.js";
import type { Pipeable } from "./Pipeable.js";
import { type Predicate } from "./Predicate.js";
import * as TxRef from "./TxRef.js";
declare const TypeId = "~effect/TxPriorityQueue";

export interface TxPriorityQueue<in out A> extends Inspectable, Pipeable {
    readonly [TypeId]: typeof TypeId;
    readonly ref: TxRef.TxRef<Chunk<A>>;
    readonly ord: Order<A>;
}

export declare const empty: <A>(order: Order<A>) => Effect.Effect<TxPriorityQueue<A>>;

export declare function fromIterable<A>(order: Order<A>): (iterable: Iterable<A>) => Effect.Effect<TxPriorityQueue<A>>;
export declare function fromIterable<A>(order: Order<A>, iterable: Iterable<A>): Effect.Effect<TxPriorityQueue<A>>;

export declare const make: <A>(order: Order<A>) => (...elements: Array<A>) => Effect.Effect<TxPriorityQueue<A>>;

export declare const size: <A>(self: TxPriorityQueue<A>) => Effect.Effect<number>;

export declare const isEmpty: <A>(self: TxPriorityQueue<A>) => Effect.Effect<boolean>;

export declare const isNonEmpty: <A>(self: TxPriorityQueue<A>) => Effect.Effect<boolean>;

export declare const peek: <A>(self: TxPriorityQueue<A>) => Effect.Effect<A>;

export declare const peekOption: <A>(self: TxPriorityQueue<A>) => Effect.Effect<Option<A>>;

export declare const offer: {
    
    <A>(value: A): (self: TxPriorityQueue<A>) => Effect.Effect<void>;
    
    <A>(self: TxPriorityQueue<A>, value: A): Effect.Effect<void>;
};

export declare const offerAll: {
    
    <A>(values: Iterable<A>): (self: TxPriorityQueue<A>) => Effect.Effect<void>;
    
    <A>(self: TxPriorityQueue<A>, values: Iterable<A>): Effect.Effect<void>;
};

export declare const take: <A>(self: TxPriorityQueue<A>) => Effect.Effect<A>;

export declare const takeAll: <A>(self: TxPriorityQueue<A>) => Effect.Effect<Array<A>>;

export declare const takeOption: <A>(self: TxPriorityQueue<A>) => Effect.Effect<Option<A>>;

export declare const takeUpTo: {
    
    (n: number): <A>(self: TxPriorityQueue<A>) => Effect.Effect<Array<A>>;
    
    <A>(self: TxPriorityQueue<A>, n: number): Effect.Effect<Array<A>>;
};

export declare const removeIf: {
    
    <A>(predicate: Predicate<A>): (self: TxPriorityQueue<A>) => Effect.Effect<void>;
    
    <A>(self: TxPriorityQueue<A>, predicate: Predicate<A>): Effect.Effect<void>;
};

export declare const retainIf: {
    
    <A>(predicate: Predicate<A>): (self: TxPriorityQueue<A>) => Effect.Effect<void>;
    
    <A>(self: TxPriorityQueue<A>, predicate: Predicate<A>): Effect.Effect<void>;
};

export declare const toArray: <A>(self: TxPriorityQueue<A>) => Effect.Effect<Array<A>>;

export declare const isTxPriorityQueue: (u: unknown) => u is TxPriorityQueue<unknown>;
export {};
