
import type * as Filter from "./Filter.js";
import type * as Option from "./Option.js";
import type { Pipeable } from "./Pipeable.js";
import * as Predicate from "./Predicate.js";
import type * as Result from "./Result.js";
import type * as T from "./Types.js";
import type { Unify } from "./Unify.js";
declare const TypeId = "~effect/Match/Matcher";
type Contextual<P, Fallback> = [P] extends [never] ? Fallback : P;
type TagHandlers<D extends string, R, Ret, Args extends Array<any>> = {
    readonly [Tag in Types.Tags<D, R> & string]: (_: Extract<R, Record<D, Tag>>, ...args: Args) => Ret;
};
type PartialTagHandlers<D extends string, R, Ret, Args extends Array<any>> = {
    readonly [Tag in Types.Tags<D, R> & string]?: ((_: Extract<R, Record<D, Tag>>, ...args: Args) => Ret) | undefined;
};
type ValueTagHandlers<I> = {
    readonly [Tag in Types.Tags<"_tag", I> & string]: (_: Extract<I, {
        readonly _tag: Tag;
    }>) => any;
};
type LiteralKeys<R, All = Extract<R, string | number>> = R extends string | number ? {} extends Record<R, unknown> ? never : R extends number ? `${R}` extends All ? never : R : R extends `${infer N extends number}` ? N extends All ? never : R : R extends "NaN" | "Infinity" | "-Infinity" ? number extends All ? never : R : R : never;
type LiteralHandlers<R, Ret, Args extends Array<any>> = [Exclude<R, LiteralKeys<R>>] extends [never] ? {
    readonly [K in LiteralKeys<R>]: (_: K, ...args: Args) => Ret;
} : never;
type PartialLiteralHandlers<R, Ret, Args extends Array<any>> = {
    readonly [K in LiteralKeys<R>]?: ((_: K, ...args: Args) => Ret) | undefined;
};
type HandledKeys<P, Keys extends keyof P = keyof P> = {
    readonly [K in Keys]-?: undefined extends P[K] ? never : K;
}[Keys];

export type ValueFlavor = "value";

export type Matcher<Input, Filters, RemainingApplied, Result, Flavor, Return = any, Args extends Array<any> = []> = TypeMatcher<Input, Filters, RemainingApplied, Result, Return, Args> | ValueMatcher<Input, Filters, RemainingApplied, Result, Input, Return, Flavor>;

export interface TypeMatcher<in Input, out Filters, out Remaining, out Result, out Return = any, in Args extends Array<any> = []> extends Pipeable {
    readonly _tag: "TypeMatcher";
    readonly [TypeId]: {
        readonly _input: T.Contravariant<Input>;
        readonly _filters: T.Covariant<Filters>;
        readonly _remaining: T.Covariant<Remaining>;
        readonly _result: T.Covariant<Result>;
        readonly _return: T.Covariant<Return>;
        readonly _args: T.Contravariant<Args>;
    };
    readonly cases: ReadonlyArray<Case>;
    readonly select: (...args: Array<any>) => unknown;
    add<I, R, RA, A>(_case: Case): TypeMatcher<I, R, RA, A, Return, Args>;
}

export interface ValueMatcher<in Input, Filters, out Remaining, out Result, Provided, out Return = any, out Flavor = ValueFlavor> extends Pipeable {
    readonly _tag: "ValueMatcher";
    readonly [TypeId]: {
        readonly _input: T.Contravariant<Input>;
        readonly _filters: T.Covariant<Filters>;
        readonly _result: T.Covariant<Result>;
        readonly _return: T.Covariant<Return>;
        readonly _flavor: T.Covariant<Flavor>;
    };
    readonly provided: Provided;
    readonly value: Result.Result<Provided, Remaining>;
    add<I, R, RA, A, Provided>(_case: Case): ValueMatcher<I, R, RA, A, Provided>;
}

export type Case = When | Not;

export interface When {
    readonly _tag: "When";
    guard(u: unknown): boolean;
    evaluate(input: unknown, ...args: Array<any>): any;
}

export interface Not {
    readonly _tag: "Not";
    guard(u: unknown): boolean;
    evaluate(input: unknown, ...args: Array<any>): any;
}

export declare const type: <I>() => Matcher<I, Types.Without<never>, I, never, never>;

export declare const fn: <Args extends Array<any>, I>(select: (...args: Args) => I) => Matcher<I, Types.Without<never>, I, never, never, any, Args>;

export declare const value: <const I>(i: I) => Matcher<I, Types.Without<never>, I, never, ValueFlavor>;

export declare const valueTags: {
    
    <const I, P extends ValueTagHandlers<I> & {
        readonly [Tag in Exclude<keyof P, Types.Tags<"_tag", I>>]: never;
    }>(fields: Contextual<P, ValueTagHandlers<I>>): (input: I) => Unify<ReturnType<P[keyof P]>>;
    
    <const I, P extends ValueTagHandlers<I> & {
        readonly [Tag in Exclude<keyof P, Types.Tags<"_tag", I>>]: never;
    }>(input: I, fields: Contextual<P, ValueTagHandlers<I>>): Unify<ReturnType<P[keyof P]>>;
};

export declare const typeTags: {
    
    <I, Ret>(): <P extends {
        readonly [Tag in Types.Tags<"_tag", I> & string]: (_: Extract<I, {
            readonly _tag: Tag;
        }>) => Ret;
    } & {
        readonly [Tag in Exclude<keyof P, Types.Tags<"_tag", I>>]: never;
    }>(fields: P) => (input: I) => Ret;
    
    <I>(): <P extends {
        readonly [Tag in Types.Tags<"_tag", I> & string]: (_: Extract<I, {
            readonly _tag: Tag;
        }>) => any;
    } & {
        readonly [Tag in Exclude<keyof P, Types.Tags<"_tag", I>>]: never;
    }>(fields: P) => (input: I) => Unify<ReturnType<P[keyof P]>>;
};

export declare const withReturnType: <Ret>() => <I, F, R, A, Pr, _, Args extends Array<any>>(self: Matcher<I, F, R, A, Pr, _, Args>) => [Ret] extends [[A] extends [never] ? any : A] ? Matcher<I, F, R, A, Pr, Ret, Args> : "withReturnType constraint does not extend Result type";
type PatternKey<K> = K extends number ? `${K}` : K;
type PatternKeys<A> = object extends A ? PropertyKey : A extends object ? PatternKey<keyof A> : never;
type ObjectPatternGuard<A, P> = [P] extends [Function | ReadonlyArray<any> | SafeRefinement<never, any>] ? unknown : [P] extends [object] ? {
    readonly [K in Exclude<PatternKey<keyof P>, PatternKeys<A>>]: never;
} : unknown;
type ExactPattern<R, P> = (Types.PatternPrimitive<R> | Types.PatternBase<R>) & ObjectPatternGuard<R, P>;
type ExactPatterns<R, P> = {
    readonly [I in keyof P]: I extends number | `${number}` ? P[I] & ExactPattern<R, P[I]> : P[I];
};

export declare const when: <R, const P extends ExactPattern<R, P>, Ret, Args extends Array<any>, Fn extends (_: Types.WhenMatch<R, P>, ...args: Args) => Ret>(pattern: P, f: Fn) => <I, F, A, Pr>(self: Matcher<I, F, R, A, Pr, Ret, Args>) => Matcher<I, Types.AddWithout<F, Types.PForExclude<P>>, Types.ApplyFilters<I, Types.AddWithout<F, Types.PForExclude<P>>>, A | ReturnType<Fn>, Pr, Ret, Args>;

export declare const whenOr: <R, const P extends ReadonlyArray<Types.PatternPrimitive<R> | Types.PatternBase<R>>, Ret, Args extends Array<any>, Fn extends (_: Types.WhenMatch<R, P[number]>, ...args: Args) => Ret>(...args: [...patterns: ExactPatterns<R, P>, f: Fn]) => <I, F, A, Pr>(self: Matcher<I, F, R, A, Pr, Ret, Args>) => Matcher<I, Types.AddWithout<F, Types.PForExclude<P[number]>>, Types.ApplyFilters<I, Types.AddWithout<F, Types.PForExclude<P[number]>>>, A | ReturnType<Fn>, Pr, Ret, Args>;

export declare const whenAnd: <R, const P extends ReadonlyArray<Types.PatternPrimitive<R> | Types.PatternBase<R>>, Ret, Args extends Array<any>, Fn extends (_: Types.WhenMatch<R, T.UnionToIntersection<P[number]>>, ...args: Args) => Ret>(...args: [...patterns: ExactPatterns<R, P>, f: Fn]) => <I, F, A, Pr>(self: Matcher<I, F, R, A, Pr, Ret, Args>) => Matcher<I, Types.AddWithout<F, Types.PForExclude<T.UnionToIntersection<P[number]>>>, Types.ApplyFilters<I, Types.AddWithout<F, Types.PForExclude<T.UnionToIntersection<P[number]>>>>, A | ReturnType<Fn>, Pr, Ret, Args>;

export declare const whenFilter: <Input, Pass, Fail, Ret, Args extends Array<any>, Fn extends (_: Pass, ...args: Args) => Ret>(filter: Filter.Filter<Input, Pass, Fail>, f: Fn) => <I, F, R extends Input, A, Pr>(self: Matcher<I, F, R, A, Pr, Ret, Args>) => Matcher<I, F, R, A | ReturnType<Fn>, Pr, Ret, Args>;

export declare const discriminator: <D extends string>(field: D) => <R, P extends Types.Tags<D, R> & string, Ret, Fn extends (_: Extract<R, Record<D, P>>, ...args: Args) => Ret, Args extends Array<any> = []>(...pattern: [first: P, ...values: Array<P>, f: Fn]) => <I, F, A, Pr>(self: Matcher<I, F, R, A, Pr, Ret, Args>) => Matcher<I, Types.AddWithout<F, Extract<R, Record<D, P>>>, Types.ApplyFilters<I, Types.AddWithout<F, Extract<R, Record<D, P>>>>, A | ReturnType<Fn>, Pr, Ret, Args>;

export declare const discriminatorStartsWith: <D extends string>(field: D) => <R, P extends string, Ret, Fn extends (_: Extract<R, Record<D, `${P}${string}`>>, ...args: Args) => Ret, Args extends Array<any> = []>(pattern: P, f: Fn) => <I, F, A, Pr>(self: Matcher<I, F, R, A, Pr, Ret, Args>) => Matcher<I, Types.AddWithout<F, Extract<R, Record<D, `${P}${string}`>>>, Types.ApplyFilters<I, Types.AddWithout<F, Extract<R, Record<D, `${P}${string}`>>>>, A | ReturnType<Fn>, Pr, Ret, Args>;

export declare const discriminators: <D extends string>(field: D) => <R, Ret, P extends PartialTagHandlers<D, R, Ret, Args> & {
    readonly [Tag in Exclude<keyof P, Types.Tags<D, R>>]: never;
}, Args extends Array<any> = []>(fields: Contextual<P, PartialTagHandlers<D, R, Ret, Args>>) => <I, F, A, Pr>(self: Matcher<I, F, R, A, Pr, Ret, Args>) => Matcher<I, Types.AddWithout<F, Extract<R, Record<D, HandledKeys<P>>>>, Types.ApplyFilters<I, Types.AddWithout<F, Extract<R, Record<D, HandledKeys<P>>>>>, A | ReturnType<P[keyof P] & {}>, Pr, Ret, Args>;

export declare const discriminatorsExhaustive: <D extends string>(field: D) => <R, Ret, P extends TagHandlers<D, R, Ret, Args> & {
    readonly [Tag in Exclude<keyof P, Types.Tags<D, R>>]: never;
}, Args extends Array<any> = []>(fields: Contextual<P, TagHandlers<D, R, Ret, Args>>) => <I, F, A, Pr>(self: Matcher<I, F, R, A, Pr, Ret, Args>) => [Pr] extends [never] ? [Args] extends [[]] ? (u: I) => Unify<A | ReturnType<P[keyof P]>> : (...args: Args) => Unify<A | ReturnType<P[keyof P]>> : Unify<A | ReturnType<P[keyof P]>>;

export declare const tag: <R, P extends Types.Tags<"_tag", R> & string, Ret, Args extends Array<any>, Fn extends (_: Extract<R, Record<"_tag", P>>, ...args: Args) => Ret>(...pattern: [first: P, ...values: Array<P>, f: Fn]) => <I, F, A, Pr>(self: Matcher<I, F, R, A, Pr, Ret, Args>) => Matcher<I, Types.AddWithout<F, Extract<R, Record<"_tag", P>>>, Types.ApplyFilters<I, Types.AddWithout<F, Extract<R, Record<"_tag", P>>>>, ReturnType<Fn> | A, Pr, Ret, Args>;

export declare const tagStartsWith: <R, P extends string, Ret, Fn extends (_: Extract<R, Record<"_tag", `${P}${string}`>>, ...args: Args) => Ret, Args extends Array<any> = []>(pattern: P, f: Fn) => <I, F, A, Pr>(self: Matcher<I, F, R, A, Pr, Ret, Args>) => Matcher<I, Types.AddWithout<F, Extract<R, Record<"_tag", `${P}${string}`>>>, Types.ApplyFilters<I, Types.AddWithout<F, Extract<R, Record<"_tag", `${P}${string}`>>>>, ReturnType<Fn> | A, Pr, Ret, Args>;

export declare const tags: <R, Ret, P extends PartialTagHandlers<"_tag", R, Ret, Args> & {
    readonly [Tag in Exclude<keyof P, Types.Tags<"_tag", R>>]: never;
}, Args extends Array<any> = []>(fields: Contextual<P, PartialTagHandlers<"_tag", R, Ret, Args>>) => <I, F, A, Pr>(self: Matcher<I, F, R, A, Pr, Ret, Args>) => Matcher<I, Types.AddWithout<F, Extract<R, Record<"_tag", HandledKeys<P>>>>, Types.ApplyFilters<I, Types.AddWithout<F, Extract<R, Record<"_tag", HandledKeys<P>>>>>, A | ReturnType<P[keyof P] & {}>, Pr, Ret, Args>;

export declare const tagsExhaustive: <R, Ret, P extends TagHandlers<"_tag", R, Ret, Args> & {
    readonly [Tag in Exclude<keyof P, Types.Tags<"_tag", R>>]: never;
}, Args extends Array<any> = []>(fields: Contextual<P, TagHandlers<"_tag", R, Ret, Args>>) => <I, F, A, Pr>(self: Matcher<I, F, R, A, Pr, Ret, Args>) => [Pr] extends [never] ? [Args] extends [[]] ? (u: I) => Unify<A | ReturnType<P[keyof P]>> : (...args: Args) => Unify<A | ReturnType<P[keyof P]>> : Unify<A | ReturnType<P[keyof P]>>;

export declare const literals: <R, Ret, P extends PartialLiteralHandlers<R, Ret, Args> & {
    readonly [K in Exclude<keyof P, LiteralKeys<R>>]: never;
}, Args extends Array<any> = []>(fields: Contextual<P, PartialLiteralHandlers<R, Ret, Args>>) => <I, F, A, Pr>(self: Matcher<I, F, R, A, Pr, Ret, Args>) => Matcher<I, Types.AddWithout<F, Extract<R, HandledKeys<P>>>, Types.ApplyFilters<I, Types.AddWithout<F, Extract<R, HandledKeys<P>>>>, A | ReturnType<P[keyof P] & {}>, Pr, Ret, Args>;

export declare const literalsExhaustive: <R, Ret, P extends LiteralHandlers<R, Ret, Args> & {
    readonly [K in Exclude<keyof P, LiteralKeys<R>>]: never;
}, Args extends Array<any> = []>(fields: Contextual<P, LiteralHandlers<R, Ret, Args>>) => <I, F, A, Pr>(self: Matcher<I, F, R, A, Pr, Ret, Args>) => [Pr] extends [never] ? [Args] extends [[]] ? (u: I) => Unify<A | ReturnType<P[keyof P]>> : (...args: Args) => Unify<A | ReturnType<P[keyof P]>> : Unify<A | ReturnType<P[keyof P]>>;

export declare const not: <R, const P extends ExactPattern<R, P>, Ret, Args extends Array<any>, Fn extends (_: Types.NotMatch<R, P>, ...args: Args) => Ret>(pattern: P, f: Fn) => <I, F, A, Pr>(self: Matcher<I, F, R, A, Pr, Ret, Args>) => Matcher<I, Types.AddOnly<F, Types.WhenMatch<R, P>>, Types.ApplyFilters<I, Types.AddOnly<F, Types.WhenMatch<R, P>>>, A | ReturnType<Fn>, Pr, Ret, Args>;

export declare const nonEmptyString: SafeRefinement<string, never>;

export declare const is: <Literals extends ReadonlyArray<string | number | bigint | boolean | null>>(...literals: Literals) => SafeRefinement<Literals[number]>;

export declare const string: Predicate.Refinement<unknown, string>;

export declare const number: Predicate.Refinement<unknown, number>;

export declare const any: SafeRefinement<unknown, any>;

export declare const defined: <A>(u: A) => u is A & {};

export declare const boolean: Predicate.Refinement<unknown, boolean>;
declare const _undefined: Predicate.Refinement<unknown, undefined>;
export { 

_undefined as undefined };
declare const _null: Predicate.Refinement<unknown, null>;
export { 

_null as null };

export declare const bigint: Predicate.Refinement<unknown, bigint>;

export declare const symbol: Predicate.Refinement<unknown, symbol>;

export declare const date: Predicate.Refinement<unknown, Date>;

export declare const record: Predicate.Refinement<unknown, {
    [x: PropertyKey]: unknown;
}>;

export declare const instanceOf: <A extends abstract new (...args: any) => any>(constructor: A) => SafeRefinement<InstanceType<A>, never>;

export declare const instanceOfUnsafe: <A extends abstract new (...args: any) => any>(constructor: A) => SafeRefinement<InstanceType<A>, InstanceType<A>>;

export declare const orElse: <RA, Ret, Args extends Array<any>, F extends (_: RA, ...args: Args) => Ret>(f: F) => <I, R, A, Pr>(self: Matcher<I, R, RA, A, Pr, Ret, Args>) => [Pr] extends [never] ? [Args] extends [[]] ? (input: I) => Unify<ReturnType<F> | A> : (...args: Args) => Unify<ReturnType<F> | A> : Unify<ReturnType<F> | A>;

export declare const orElseAbsurd: <I, R, RA, A, Pr, Ret, Args extends Array<any>>(self: Matcher<I, R, RA, A, Pr, Ret, Args>) => [Pr] extends [never] ? [Args] extends [[]] ? (input: I) => Unify<A> : (...args: Args) => Unify<A> : Unify<A>;

export declare const result: <I, F, R, A, Pr, Ret, Args extends Array<any>>(self: Matcher<I, F, R, A, Pr, Ret, Args>) => [Pr] extends [never] ? [Args] extends [[]] ? (input: I) => Result.Result<Unify<A>, R> : (...args: Args) => Result.Result<Unify<A>, R> : Result.Result<Unify<A>, R>;

export declare const option: <I, F, R, A, Pr, Ret, Args extends Array<any>>(self: Matcher<I, F, R, A, Pr, Ret, Args>) => [Pr] extends [never] ? [Args] extends [[]] ? (input: I) => Option.Option<Unify<A>> : (...args: Args) => Option.Option<Unify<A>> : Option.Option<Unify<A>>;

export declare const exhaustive: <I, F, A, Pr, Ret, Args extends Array<any>>(self: Matcher<I, F, never, A, Pr, Ret, Args>) => [Pr] extends [never] ? [Args] extends [[]] ? (u: I) => Unify<A> : (...args: Args) => Unify<A> : Unify<A>;
declare const SafeRefinementId = "~effect/Match/SafeRefinement";

export interface SafeRefinement<in A, out R = A> {
    readonly [SafeRefinementId]: (a: A) => R;
}
declare const Fail: unique symbol;
type Fail = typeof Fail;

export declare namespace Types {
    
    type WhenMatch<R, P> = [
        0
    ] extends [1 & R] ? ResolvePred<P> : P extends SafeRefinement<infer SP, never> ? SP : P extends Predicate.Refinement<infer _R, infer RP> ? [Extract<R, RP>] extends [infer X] ? [X] extends [never] ? RP : X : never : P extends PredicateA<infer PP> ? PP : ExtractMatch<R, P>;
    
    type NotMatch<R, P> = Exclude<R, ExtractMatch<R, PForNotMatch<P>>>;
    type PForNotMatch<P> = [ToInvertedRefinement<P>] extends [infer X] ? X : never;
    
    type PForMatch<P> = [ResolvePred<P>] extends [infer X] ? X : never;
    
    type PForExclude<P> = [SafeRefinementR<ToSafeRefinement<P>>] extends [infer X] ? X : never;
    type PredicateA<A> = Predicate.Predicate<A> | Predicate.Refinement<A, A>;
    type SafeRefinementR<A> = A extends never ? never : A extends SafeRefinement<infer _, infer R> ? R : A extends Function ? A : A extends Record<string, any> ? {
        [K in keyof A]: SafeRefinementR<A[K]>;
    } : A;
    type ResolvePred<A, Input = any> = A extends never ? never : A extends SafeRefinement<infer _A, infer _R> ? _A : A extends Predicate.Refinement<Input, infer P> ? P : A extends Predicate.Predicate<infer P> ? P : A extends Record<string, any> ? {
        [K in keyof A]: ResolvePred<A[K]>;
    } : A;
    type ToSafeRefinement<A> = A extends never ? never : A extends Predicate.Refinement<any, infer P> ? SafeRefinement<P, P> : A extends Predicate.Predicate<infer P> ? SafeRefinement<P, never> : A extends SafeRefinement<any> ? A : A extends Record<string, any> ? {
        [K in keyof A]: ToSafeRefinement<A[K]>;
    } : NonLiteralsTo<A, never>;
    type ToInvertedRefinement<A> = A extends never ? never : A extends Predicate.Refinement<any, infer P> ? SafeRefinement<P> : A extends Predicate.Predicate<infer _P> ? SafeRefinement<never> : A extends SafeRefinement<infer _A, infer _R> ? SafeRefinement<_R> : A extends Record<string, any> ? {
        [K in keyof A]: ToInvertedRefinement<A[K]>;
    } : NonLiteralsTo<A, never>;
    type NonLiteralsTo<A, T> = [A] extends [string | number | boolean | bigint] ? [string] extends [A] ? T : [number] extends [A] ? T : [boolean] extends [A] ? T : [bigint] extends [A] ? T : A : A;
    
    type PatternBase<A> = A extends ReadonlyArray<infer _T> ? ReadonlyArray<any> | PatternPrimitive<A> : A extends Record<string, any> ? Partial<{
        [K in keyof A]: PatternPrimitive<A[K] & {}> | PatternBase<A[K] & {}>;
    }> : never;
    
    type PatternPrimitive<A> = PredicateA<A> | A | SafeRefinement<any>;
    
    interface Without<out X> {
        readonly _tag: "Without";
        readonly _X: X;
    }
    
    interface Only<out X> {
        readonly _tag: "Only";
        readonly _X: X;
    }
    
    type AddWithout<A, X> = [A] extends [Without<infer WX>] ? Without<X | WX> : [A] extends [Only<infer OX>] ? Only<Exclude<OX, X>> : never;
    
    type AddOnly<A, X> = [A] extends [Without<infer WX>] ? [X] extends [WX] ? never : Only<X> : [A] extends [Only<infer OX>] ? [X] extends [OX] ? Only<X> : never : never;
    
    type ApplyFilters<I, A> = A extends Only<infer X> ? X : A extends Without<infer X> ? Exclude<I, X> : never;
    
    type Tags<D extends string, P> = P extends Record<D, infer X> ? X : never;
    
    type ArrayToIntersection<A extends ReadonlyArray<any>> = T.UnionToIntersection<A[number]>;
    
    type ExtractMatch<I, P> = [ExtractAndNarrow<I, P>] extends [infer EI] ? EI : never;
    type Replace<A, B> = A extends Function ? A : A extends Record<string | number, any> ? {
        [K in keyof A]: K extends keyof B ? Replace<A[K], B[K]> : A[K];
    } : [B] extends [A] ? B : A;
    type MaybeReplace<I, P> = [P] extends [I] ? P : [I] extends [P] ? Replace<I, P> : Fail;
    type BuiltInObjects = Function | Date | RegExp | Generator | {
        readonly [Symbol.toStringTag]: string;
    };
    type IsPlainObject<T> = T extends BuiltInObjects ? false : T extends Record<string, any> ? true : false;
    type Simplify<A> = {
        [K in keyof A]: A[K];
    } & {};
    type NarrowArrayPattern<I extends ReadonlyArray<any>, P extends ReadonlyArray<any>> = number extends I["length"] ? number extends P["length"] ? MapArrayPattern<I, P> : P["length"] extends Required<P>["length"] ? NarrowArrayPrefix<I, P> : MapArrayPattern<I, P> : MapArrayPattern<I, P>;
    type MapArrayPattern<I, P> = {
        readonly [K in keyof I]: K extends keyof P ? ExtractAndNarrow<I[K], P[K]> : I[K];
    } extends infer R ? Fail extends R[keyof R] ? never : R : never;
    type NarrowArrayPrefix<I extends ReadonlyArray<any>, P extends ReadonlyArray<any>, Out extends ReadonlyArray<any> = readonly []> = P extends readonly [infer PH, ...infer PT] ? I extends readonly [infer IH, ...infer IT] ? [
        ExtractAndNarrow<IH, PH>
    ] extends [infer N] ? [N] extends [never] ? never : NarrowArrayPrefix<IT, PT, readonly [...Out, N]> : never : NarrowArrayPrefix<readonly [I[number], ...Array<I[number]>], P, Out> : readonly [...Out, ...I];
    type ExtractAndNarrow<Input, P> = P extends Predicate.Refinement<infer _In, infer _Out> ? _Out extends Input ? Extract<_Out, Input> : Extract<Input, _Out> : P extends SafeRefinement<infer _In, infer _R> ? [0] extends [1 & _R] ? Input : _In extends Input ? Extract<_In, Input> : Extract<Input, _In> : P extends Predicate.Predicate<infer _In> ? Extract<Input, _In> : Input extends infer I ? Exclude<I extends ReadonlyArray<any> ? P extends ReadonlyArray<any> ? NarrowArrayPattern<I, P> : never : IsPlainObject<I> extends true ? string extends keyof I ? I extends P ? I : never : symbol extends keyof I ? I extends P ? I : never : Simplify<{
        [RK in Extract<keyof I, keyof P>]-?: ExtractAndNarrow<I[RK], P[RK]>;
    } & Omit<I, keyof P>> extends infer R ? keyof P extends NonFailKeys<R> ? R : never : never : MaybeReplace<I, P> extends infer R ? [I] extends [R] ? I : R : never, Fail> : never;
    type NonFailKeys<A> = keyof A & {} extends infer K ? K extends keyof A ? A[K] extends Fail ? never : K : never : never;
}
