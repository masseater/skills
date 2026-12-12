
import type * as Effect from "./Effect.js";
import type * as Fiber from "./Fiber.js";

export declare const Prototype: <A extends Effect.Effect<any, any, any>>(options: {
    readonly label: string;
    readonly evaluate: (this: A, fiber: Fiber.Fiber<any, any>) => Effect.Effect<Effect.Success<A>, Effect.Error<A>, Effect.Services<A>>;
}) => Effect.Effect<Effect.Success<A>, Effect.Error<A>, Effect.Services<A>>;
declare const Base: new <A, E, R>() => Effect.Effect<A, E, R>;

export declare abstract class Class<A, E = never, R = never> extends Base<A, E, R> {
    abstract asEffect(): Effect.Effect<A, E, R>;
}
type AsEffectReturn<Self> = Self extends {
    asEffect(): infer A extends Effect.Effect<any, any, any>;
} ? A : never;
declare abstract class MixinBase extends Class<any, any, any> {
    constructor(...args: ReadonlyArray<any>);
    readonly [Effect.TypeId]: AsEffectReturn<this>[Effect.TypeId];
    [Symbol.iterator](): Effect.EffectIterator<AsEffectReturn<this>>;
}

export declare const Mixin: <TBase extends abstract new (...args: ReadonlyArray<any>) => object>(klass: TBase) => TBase & typeof MixinBase;
export {};
