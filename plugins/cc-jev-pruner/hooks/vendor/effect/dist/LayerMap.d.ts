
import * as Context from "./Context.js";
import * as Duration from "./Duration.js";
import * as Effect from "./Effect.js";
import * as Layer from "./Layer.js";
import type * as Option from "./Option.js";
import * as RcMap from "./RcMap.js";
import * as Scope from "./Scope.js";
import type { NoExcessProperties } from "./Types.js";
declare const TypeId = "~effect/LayerMap";
type IdleTimeToLiveInput<K> = Duration.Input | ((key: K) => Duration.Input);

export interface LayerMap<in out K, in out I, in out E = never> {
    readonly [TypeId]: typeof TypeId;
    
    readonly rcMap: RcMap.RcMap<K, Context.Context<I>, E>;
    
    get(key: K): Layer.Layer<I, E>;
    
    contextEffect(key: K): Effect.Effect<Context.Context<I>, E, Scope.Scope>;
    
    contextEffectOption(key: K): Effect.Effect<Option.Option<Context.Context<I>>, E, Scope.Scope>;
    
    invalidate(key: K): Effect.Effect<void>;
}

export declare const make: <K, L extends Layer.Layer<any, any, any>, PreloadKeys extends Iterable<K> | undefined = undefined>(lookup: (key: K) => L, options?: {
    readonly idleTimeToLive?: IdleTimeToLiveInput<K> | undefined;
    
    readonly preloadKeys?: PreloadKeys;
} | undefined) => Effect.Effect<LayerMap<K, Layer.Success<L>, Layer.Error<L>>, PreloadKeys extends undefined ? never : Layer.Error<L>, Scope.Scope | Layer.Services<L>>;

export declare const fromRecord: <const Layers extends Record<PropertyKey, Layer.Layer<any, any, any>>, const Preload extends boolean = false>(layers: Layers, options?: {
    readonly idleTimeToLive?: IdleTimeToLiveInput<keyof Layers> | undefined;
    
    readonly preload?: Preload | undefined;
} | undefined) => Effect.Effect<LayerMap<keyof Layers, Layer.Success<Layers[keyof Layers]>, Layer.Error<Layers[keyof Layers]>>, Preload extends true ? Layer.Error<Layers[keyof Layers]> : never, Scope.Scope | (Layers[keyof Layers] extends Layer.Layer<infer _A, infer _E, infer _R> ? _R : never)>;

export interface TagClass<in out Self, in out Id extends string, in out K, in out I, in out E, in out R, in out LE, in out Deps extends Layer.Layer<any, any, any>> extends Context.ServiceClass<Self, Id, LayerMap<K, I, E>> {
    
    readonly layer: Layer.Layer<Self, (Deps extends Layer.Layer<infer _A, infer _E, infer _R> ? _E : never) | LE, Exclude<R, (Deps extends Layer.Layer<infer _A, infer _E, infer _R> ? _A : never)> | (Deps extends Layer.Layer<infer _A, infer _E, infer _R> ? _R : never)>;
    
    readonly layerNoDeps: Layer.Layer<Self, LE, R>;
    
    readonly get: (key: K) => Layer.Layer<I, E, Self>;
    
    readonly contextEffect: (key: K) => Effect.Effect<Context.Context<I>, E, Scope.Scope | Self>;
    
    readonly contextEffectOption: (key: K) => Effect.Effect<Option.Option<Context.Context<I>>, E, Scope.Scope | Self>;
    
    readonly invalidate: (key: K) => Effect.Effect<void, never, Self>;
}

export declare const Service: <Self>() => <const Id extends string, const Options extends NoExcessProperties<{
    readonly lookup: (key: any) => Layer.Layer<any, any, any>;
    readonly dependencies?: ReadonlyArray<Layer.Layer<any, any, any>> | undefined;
    readonly idleTimeToLive?: IdleTimeToLiveInput<any> | undefined;
    
    readonly preloadKeys?: Iterable<Options extends {
        readonly lookup: (key: infer K) => any;
    } ? K : never> | undefined;
}, Options> | NoExcessProperties<{
    readonly layers: Record<PropertyKey, Layer.Layer<any, any, any>>;
    readonly dependencies?: ReadonlyArray<Layer.Layer<any, any, any>> | undefined;
    readonly idleTimeToLive?: IdleTimeToLiveInput<any> | undefined;
    
    readonly preload?: boolean | undefined;
}, Options>>(id: Id, options: Options) => TagClass<Self, Id, Options extends {
    readonly lookup: (key: infer K) => any;
} ? K : Options extends {
    readonly layers: infer Layers;
} ? keyof Layers : never, Service.Success<Options>, Service.Error<Options>, Service.Services<Options>, Options extends {
    readonly preload: true;
} ? Service.Error<Options> : Options extends {
    readonly preloadKeys: Iterable<any>;
} ? Service.Error<Options> : never, Options extends {
    readonly dependencies: ReadonlyArray<Layer.Layer<any, any, any>>;
} ? Options["dependencies"][number] : never>;

export declare namespace Service {
    
    type Key<Options> = Options extends {
        readonly lookup: (key: infer K) => any;
    } ? K : Options extends {
        readonly layers: infer Layers;
    } ? keyof Layers : never;
    
    type Layers<Options> = Options extends {
        readonly lookup: (key: infer _K) => infer Layers;
    } ? Layers : Options extends {
        readonly layers: infer Layers;
    } ? Layers[keyof Layers] : never;
    
    type Success<Options> = Layers<Options> extends Layer.Layer<infer _A, infer _E, infer _R> ? _A : never;
    
    type Error<Options> = Layers<Options> extends Layer.Layer<infer _A, infer _E, infer _R> ? _E : never;
    
    type Services<Options> = Layers<Options> extends Layer.Layer<infer _A, infer _E, infer _R> ? _R : never;
}
export {};
