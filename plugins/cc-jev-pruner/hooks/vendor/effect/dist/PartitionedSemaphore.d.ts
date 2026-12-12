
import * as Effect from "./Effect.js";
import * as Option from "./Option.js";

export declare const PartitionedTypeId: PartitionedTypeId;

export declare const isPartitionedSemaphore: <K = unknown>(u: unknown) => u is PartitionedSemaphore<K>;

export type PartitionedTypeId = "~effect/PartitionedSemaphore";

export interface PartitionedSemaphore<in K> {
    readonly [PartitionedTypeId]: PartitionedTypeId;
    readonly capacity: number;
    readonly available: Effect.Effect<number>;
    readonly take: (key: K, permits: number) => Effect.Effect<void>;
    readonly release: (permits: number) => Effect.Effect<number>;
    readonly withPermits: (key: K, permits: number) => <A, E, R>(effect: Effect.Effect<A, E, R>) => Effect.Effect<A, E, R>;
    readonly withPermit: (key: K) => <A, E, R>(effect: Effect.Effect<A, E, R>) => Effect.Effect<A, E, R>;
    readonly withPermitsIfAvailable: (permits: number) => <A, E, R>(effect: Effect.Effect<A, E, R>) => Effect.Effect<Option.Option<A>, E, R>;
}

export interface Partitioned<in K> extends PartitionedSemaphore<K> {
}

export declare const makeUnsafe: <K = unknown>(options: {
    readonly permits: number;
}) => PartitionedSemaphore<K>;

export declare const make: <K = unknown>(options: {
    readonly permits: number;
}) => Effect.Effect<PartitionedSemaphore<K>>;

export declare const available: <K>(self: PartitionedSemaphore<K>) => Effect.Effect<number>;

export declare const capacity: <K>(self: PartitionedSemaphore<K>) => number;

export declare const take: {
    
    <K>(key: K, permits: number): (self: PartitionedSemaphore<K>) => Effect.Effect<void>;
    
    <K>(self: PartitionedSemaphore<K>, key: K, permits: number): Effect.Effect<void>;
};

export declare const release: {
    
    (permits: number): <K>(self: PartitionedSemaphore<K>) => Effect.Effect<number>;
    
    <K>(self: PartitionedSemaphore<K>, permits: number): Effect.Effect<number>;
};

export declare const withPermits: {
    
    <K>(self: PartitionedSemaphore<K>, key: K, permits: number): <A, E, R>(effect: Effect.Effect<A, E, R>) => Effect.Effect<A, E, R>;
    
    <K, A, E, R>(self: PartitionedSemaphore<K>, key: K, permits: number, effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R>;
};

export declare const withPermit: {
    
    <K>(self: PartitionedSemaphore<K>, key: K): <A, E, R>(effect: Effect.Effect<A, E, R>) => Effect.Effect<A, E, R>;
    
    <K, A, E, R>(self: PartitionedSemaphore<K>, key: K, effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R>;
};

export declare const withPermitsIfAvailable: {
    
    <K>(self: PartitionedSemaphore<K>, permits: number): <A, E, R>(effect: Effect.Effect<A, E, R>) => Effect.Effect<Option.Option<A>, E, R>;
    
    <K, A, E, R>(self: PartitionedSemaphore<K>, permits: number, effect: Effect.Effect<A, E, R>): Effect.Effect<Option.Option<A>, E, R>;
};
