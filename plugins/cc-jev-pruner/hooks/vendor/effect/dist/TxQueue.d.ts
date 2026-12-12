
import type * as Arr from "./Array.js";
import * as Cause from "./Cause.js";
import * as Effect from "./Effect.js";
import type { Inspectable } from "./Inspectable.js";
import * as Option from "./Option.js";
import { type ExcludeDone } from "./Pull.js";
import * as TxChunk from "./TxChunk.js";
import * as TxRef from "./TxRef.js";
import type * as Types from "./Types.js";

export type State<_A, E> = {
    readonly _tag: "Open";
} | {
    readonly _tag: "Closing";
    readonly cause: Cause.Cause<E>;
} | {
    readonly _tag: "Done";
    readonly cause: Cause.Cause<E>;
};
declare const EnqueueTypeId = "~effect/TxQueue/Enqueue";
declare const DequeueTypeId = "~effect/TxQueue/Dequeue";
declare const TypeId = "~effect/TxQueue";

export declare namespace TxEnqueue {
    
    interface Variance<in A, in E> {
        readonly _A: Types.Contravariant<A>;
        readonly _E: Types.Contravariant<E>;
    }
}

export declare namespace TxDequeue {
    
    interface Variance<out A, out E> {
        readonly _A: Types.Covariant<A>;
        readonly _E: Types.Covariant<E>;
    }
}

export declare namespace TxQueue {
    
    interface Variance<in out A, in out E> {
        readonly _A: Types.Invariant<A>;
        readonly _E: Types.Invariant<E>;
    }
}

export interface TxQueueState extends Inspectable {
    readonly strategy: "bounded" | "unbounded" | "dropping" | "sliding";
    readonly capacity: number;
    readonly items: TxChunk.TxChunk<any>;
    readonly stateRef: TxRef.TxRef<State<any, any>>;
}

export interface TxEnqueue<in A, in E = never> extends TxQueueState {
    readonly [EnqueueTypeId]: TxEnqueue.Variance<A, E>;
}

export interface TxDequeue<out A, out E = never> extends TxQueueState {
    readonly [DequeueTypeId]: TxDequeue.Variance<A, E>;
}

export interface TxQueue<in out A, in out E = never> extends TxEnqueue<A, E>, TxDequeue<A, E> {
    readonly [TypeId]: TxQueue.Variance<A, E>;
}

export declare const isTxEnqueue: <A = unknown, E = unknown>(u: unknown) => u is TxEnqueue<A, E>;

export declare const isTxDequeue: <A = unknown, E = unknown>(u: unknown) => u is TxDequeue<A, E>;

export declare const isTxQueue: <A = unknown, E = unknown>(u: unknown) => u is TxQueue<A, E>;

export declare const bounded: <A = never, E = never>(capacity: number) => Effect.Effect<TxQueue<A, E>>;

export declare const unbounded: <A = never, E = never>() => Effect.Effect<TxQueue<A, E>>;

export declare const dropping: <A = never, E = never>(capacity: number) => Effect.Effect<TxQueue<A, E>>;

export declare const sliding: <A = never, E = never>(capacity: number) => Effect.Effect<TxQueue<A, E>>;

export declare const offer: {
    
    <A, E>(value: A): (self: TxEnqueue<A, E>) => Effect.Effect<boolean>;
    
    <A, E>(self: TxEnqueue<A, E>, value: A): Effect.Effect<boolean>;
};

export declare const offerAll: {
    
    <A, E>(values: Iterable<A>): (self: TxEnqueue<A, E>) => Effect.Effect<Array<A>>;
    
    <A, E>(self: TxEnqueue<A, E>, values: Iterable<A>): Effect.Effect<Array<A>>;
};

export declare const take: <A, E>(self: TxDequeue<A, E>) => Effect.Effect<A, E>;

export declare const poll: <A, E>(self: TxDequeue<A, E>) => Effect.Effect<Option.Option<A>>;

export declare const takeAll: <A, E>(self: TxDequeue<A, E>) => Effect.Effect<Arr.NonEmptyArray<A>, E>;

export declare const takeN: {
    
    (n: number): <A, E>(self: TxDequeue<A, E>) => Effect.Effect<Array<A>, E>;
    
    <A, E>(self: TxDequeue<A, E>, n: number): Effect.Effect<Array<A>, E>;
};

export declare const takeBetween: {
    
    (min: number, max: number): <A, E>(self: TxDequeue<A, E>) => Effect.Effect<Array<A>, E>;
    
    <A, E>(self: TxDequeue<A, E>, min: number, max: number): Effect.Effect<Array<A>, E>;
};

export declare const peek: <A, E>(self: TxDequeue<A, E>) => Effect.Effect<A, E>;

export declare const size: (self: TxQueueState) => Effect.Effect<number>;

export declare const isEmpty: (self: TxQueueState) => Effect.Effect<boolean>;

export declare const isNonEmpty: (self: TxQueueState) => Effect.Effect<boolean>;

export declare const isFull: (self: TxQueueState) => Effect.Effect<boolean>;

export declare const interrupt: <A, E>(self: TxEnqueue<A, E>) => Effect.Effect<boolean>;

export declare const fail: {
    
    <E>(error: E): <A>(self: TxEnqueue<A, E>) => Effect.Effect<boolean>;
    
    <A, E>(self: TxEnqueue<A, E>, error: E): Effect.Effect<boolean>;
};

export declare const failCause: {
    
    <E>(cause: Cause.Cause<E>): <A>(self: TxEnqueue<A, E>) => Effect.Effect<boolean>;
    
    <A, E>(self: TxEnqueue<A, E>, cause: Cause.Cause<E>): Effect.Effect<boolean>;
};

export declare const end: <A, E>(self: TxEnqueue<A, E | Cause.Done>) => Effect.Effect<boolean>;

export declare const clear: <A, E>(self: TxEnqueue<A, E>) => Effect.Effect<Array<A>, ExcludeDone<E>>;

export declare const shutdown: <A, E>(self: TxEnqueue<A, E>) => Effect.Effect<boolean>;

export declare const isOpen: (self: TxQueueState) => Effect.Effect<boolean>;

export declare const isClosing: (self: TxQueueState) => Effect.Effect<boolean>;

export declare const isDone: (self: TxQueueState) => Effect.Effect<boolean>;

export declare const isShutdown: (self: TxQueueState) => Effect.Effect<boolean>;

export declare const awaitCompletion: (self: TxQueueState) => Effect.Effect<void>;
export {};
