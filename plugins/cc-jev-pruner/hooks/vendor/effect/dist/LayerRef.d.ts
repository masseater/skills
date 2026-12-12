
import * as Context from "./Context.js";
import type * as Duration from "./Duration.js";
import * as Effect from "./Effect.js";
import * as Layer from "./Layer.js";
import * as RcRef from "./RcRef.js";
import type * as Schedule from "./Schedule.js";
import type * as Scope from "./Scope.js";
declare const TypeId = "~effect/LayerRef";

export interface LayerRef<in out I, in out E = never> {
    readonly [TypeId]: typeof TypeId;
    
    readonly rcRef: RcRef.RcRef<Context.Context<I>, E>;
    
    readonly get: Layer.Layer<I, E>;
    
    readonly contextEffect: Effect.Effect<Context.Context<I>, E, Scope.Scope>;
    
    readonly invalidate: Effect.Effect<void>;
    
    readonly refresh: Effect.Effect<void, E>;
}

export declare const make: <I, E, R, X, const Preload extends boolean | undefined = false, SE = never, SR = never>(layer: Layer.Layer<I, E, R>, options?: {
    
    readonly idleTimeToLive?: Duration.Input | undefined;
    
    readonly preload?: Preload | undefined;
    
    readonly invalidationSchedule?: Schedule.Schedule<X, unknown, SE, SR> | undefined;
} | undefined) => Effect.Effect<LayerRef<I, E>, Preload extends true ? E : never, R | SR | Scope.Scope>;

export interface TagClass<in out Self, in out Id extends string, in out I, in out E, in out R, in out LE, in out Deps extends Layer.Layer<any, any, any>> extends Context.ServiceClass<Self, Id, LayerRef<I, E>> {
    
    readonly layer: Layer.Layer<Self, (Deps extends Layer.Layer<infer _A, infer _E, infer _R> ? _E : never) | LE, Exclude<R, (Deps extends Layer.Layer<infer _A, infer _E, infer _R> ? _A : never)> | (Deps extends Layer.Layer<infer _A, infer _E, infer _R> ? _R : never)>;
    
    readonly layerNoDeps: Layer.Layer<Self, LE, R>;
    
    readonly get: Layer.Layer<I, E, Self>;
    
    readonly contextEffect: Effect.Effect<Context.Context<I>, E, Scope.Scope | Self>;
    
    readonly invalidate: Effect.Effect<void, never, Self>;
    
    readonly refresh: Effect.Effect<void, E, Self>;
}

export declare const Service: <Self>() => <const Id extends string, I, E, R, X, const Deps extends ReadonlyArray<Layer.Layer<any, any, any>> = [], const Preload extends boolean | undefined = false, SE = never, SR = never>(id: Id, options: {
    
    readonly layer: Layer.Layer<I, E, R>;
    
    readonly dependencies?: Deps | undefined;
    
    readonly idleTimeToLive?: Duration.Input | undefined;
    
    readonly preload?: Preload | undefined;
    
    readonly invalidationSchedule?: Schedule.Schedule<X, unknown, SE, SR> | undefined;
}) => TagClass<Self, Id, I, E, R | SR, Preload extends true ? E : never, Deps[number]>;
export {};
