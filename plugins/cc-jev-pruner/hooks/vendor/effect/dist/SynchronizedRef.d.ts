
import * as Effect from "./Effect.js";
import * as Option from "./Option.js";
import type { Pipeable } from "./Pipeable.js";
import * as Ref from "./Ref.js";
import * as Semaphore from "./Semaphore.js";
declare const TypeId = "~effect/SynchronizedRef";

export interface SynchronizedRef<in out A> extends Pipeable {
    readonly [TypeId]: typeof TypeId;
    readonly backing: Ref.Ref<A>;
    readonly semaphore: Semaphore.Semaphore;
}

export declare const makeUnsafe: <A>(value: A) => SynchronizedRef<A>;

export declare const make: <A>(value: A) => Effect.Effect<SynchronizedRef<A>>;

export declare const getUnsafe: <A>(self: SynchronizedRef<A>) => A;

export declare const get: <A>(self: SynchronizedRef<A>) => Effect.Effect<A>;

export declare const getAndSet: {
    
    <A>(value: A): (self: SynchronizedRef<A>) => Effect.Effect<A>;
    
    <A>(self: SynchronizedRef<A>, value: A): Effect.Effect<A>;
};

export declare const getAndUpdate: {
    
    <A>(f: (a: A) => A): (self: SynchronizedRef<A>) => Effect.Effect<A>;
    
    <A>(self: SynchronizedRef<A>, f: (a: A) => A): Effect.Effect<A>;
};

export declare const getAndUpdateEffect: {
    
    <A, R, E>(f: (a: A) => Effect.Effect<A, E, R>): (self: SynchronizedRef<A>) => Effect.Effect<A, E, R>;
    
    <A, R, E>(self: SynchronizedRef<A>, f: (a: A) => Effect.Effect<A, E, R>): Effect.Effect<A, E, R>;
};

export declare const getAndUpdateSome: {
    
    <A>(pf: (a: A) => Option.Option<A>): (self: SynchronizedRef<A>) => Effect.Effect<A>;
    
    <A>(self: SynchronizedRef<A>, pf: (a: A) => Option.Option<A>): Effect.Effect<A>;
};

export declare const getAndUpdateSomeEffect: {
    
    <A, R, E>(pf: (a: A) => Effect.Effect<Option.Option<A>, E, R>): (self: SynchronizedRef<A>) => Effect.Effect<A, E, R>;
    
    <A, R, E>(self: SynchronizedRef<A>, pf: (a: A) => Effect.Effect<Option.Option<A>, E, R>): Effect.Effect<A, E, R>;
};

export declare const modify: {
    
    <A, B>(f: (a: A) => readonly [B, A]): (self: SynchronizedRef<A>) => Effect.Effect<B>;
    
    <A, B>(self: SynchronizedRef<A>, f: (a: A) => readonly [B, A]): Effect.Effect<B>;
};

export declare const modifyEffect: {
    
    <A, B, E, R>(f: (a: A) => Effect.Effect<readonly [B, A], E, R>): (self: SynchronizedRef<A>) => Effect.Effect<B, E, R>;
    
    <A, B, E, R>(self: SynchronizedRef<A>, f: (a: A) => Effect.Effect<readonly [B, A], E, R>): Effect.Effect<B, E, R>;
};

export declare const modifySome: {
    
    <B, A>(pf: (a: A) => readonly [B, Option.Option<A>]): (self: SynchronizedRef<A>) => Effect.Effect<B>;
    
    <A, B>(self: SynchronizedRef<A>, pf: (a: A) => readonly [B, Option.Option<A>]): Effect.Effect<B>;
};

export declare const modifySomeEffect: {
    
    <A, B, R, E>(pf: (a: A) => Effect.Effect<readonly [B, Option.Option<A>], E, R>): (self: SynchronizedRef<A>) => Effect.Effect<B, E, R>;
    
    <A, B, R, E>(self: SynchronizedRef<A>, pf: (a: A) => Effect.Effect<readonly [B, Option.Option<A>], E, R>): Effect.Effect<B, E, R>;
};

export declare const set: {
    
    <A>(value: A): (self: SynchronizedRef<A>) => Effect.Effect<void>;
    
    <A>(self: SynchronizedRef<A>, value: A): Effect.Effect<void>;
};

export declare const setAndGet: {
    
    <A>(value: A): (self: SynchronizedRef<A>) => Effect.Effect<A>;
    
    <A>(self: SynchronizedRef<A>, value: A): Effect.Effect<A>;
};

export declare const update: {
    
    <A>(f: (a: A) => A): (self: SynchronizedRef<A>) => Effect.Effect<void>;
    
    <A>(self: SynchronizedRef<A>, f: (a: A) => A): Effect.Effect<void>;
};

export declare const updateEffect: {
    
    <A, R, E>(f: (a: A) => Effect.Effect<A, E, R>): (self: SynchronizedRef<A>) => Effect.Effect<void, E, R>;
    
    <A, R, E>(self: SynchronizedRef<A>, f: (a: A) => Effect.Effect<A, E, R>): Effect.Effect<void, E, R>;
};

export declare const updateAndGet: {
    
    <A>(f: (a: A) => A): (self: SynchronizedRef<A>) => Effect.Effect<A>;
    
    <A>(self: SynchronizedRef<A>, f: (a: A) => A): Effect.Effect<A>;
};

export declare const updateAndGetEffect: {
    
    <A, R, E>(f: (a: A) => Effect.Effect<A, E, R>): (self: SynchronizedRef<A>) => Effect.Effect<A, E, R>;
    
    <A, R, E>(self: SynchronizedRef<A>, f: (a: A) => Effect.Effect<A, E, R>): Effect.Effect<A, E, R>;
};

export declare const updateSome: {
    
    <A>(f: (a: A) => Option.Option<A>): (self: SynchronizedRef<A>) => Effect.Effect<void>;
    
    <A>(self: SynchronizedRef<A>, f: (a: A) => Option.Option<A>): Effect.Effect<void>;
};

export declare const updateSomeEffect: {
    
    <A, R, E>(pf: (a: A) => Effect.Effect<Option.Option<A>, E, R>): (self: SynchronizedRef<A>) => Effect.Effect<void, E, R>;
    
    <A, R, E>(self: SynchronizedRef<A>, pf: (a: A) => Effect.Effect<Option.Option<A>, E, R>): Effect.Effect<void, E, R>;
};

export declare const updateSomeAndGet: {
    
    <A>(pf: (a: A) => Option.Option<A>): (self: SynchronizedRef<A>) => Effect.Effect<A>;
    
    <A>(self: SynchronizedRef<A>, pf: (a: A) => Option.Option<A>): Effect.Effect<A>;
};

export declare const updateSomeAndGetEffect: {
    
    <A, R, E>(pf: (a: A) => Effect.Effect<Option.Option<A>, E, R>): (self: SynchronizedRef<A>) => Effect.Effect<A, E, R>;
    
    <A, R, E>(self: SynchronizedRef<A>, pf: (a: A) => Effect.Effect<Option.Option<A>, E, R>): Effect.Effect<A, E, R>;
};
export {};
