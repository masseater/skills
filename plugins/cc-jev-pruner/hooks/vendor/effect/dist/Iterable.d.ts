
import type { NonEmptyArray } from "./Array.js";
import type { Option } from "./Option.js";
import type * as Record from "./Record.js";
import type { Result } from "./Result.js";
import type { NoInfer } from "./Types.js";

export declare const makeBy: <A>(f: (i: number) => A, options?: {
    readonly length?: number;
}) => Iterable<A>;

export declare const range: (start: number, end?: number) => Iterable<number>;

export declare const replicate: {
    
    (n: number): <A>(a: A) => Iterable<A>;
    
    <A>(a: A, n: number): Iterable<A>;
};

export declare const repeat: {
    
    (n: number): <A>(self: Iterable<A>) => Iterable<A>;
    
    <A>(self: Iterable<A>, n: number): Iterable<A>;
};

export declare const forever: <A>(self: Iterable<A>) => Iterable<A>;

export declare const fromRecord: <K extends string, A>(self: Readonly<Record<K, A>>) => Iterable<[K, A]>;

export declare const prepend: {
    
    <B>(head: B): <A>(self: Iterable<A>) => Iterable<A | B>;
    
    <A, B>(self: Iterable<A>, head: B): Iterable<A | B>;
};

export declare const prependAll: {
    
    <B>(that: Iterable<B>): <A>(self: Iterable<A>) => Iterable<A | B>;
    
    <A, B>(self: Iterable<A>, that: Iterable<B>): Iterable<A | B>;
};

export declare const append: {
    
    <B>(last: B): <A>(self: Iterable<A>) => Iterable<A | B>;
    
    <A, B>(self: Iterable<A>, last: B): Iterable<A | B>;
};

export declare const appendAll: {
    
    <B>(that: Iterable<B>): <A>(self: Iterable<A>) => Iterable<A | B>;
    
    <A, B>(self: Iterable<A>, that: Iterable<B>): Iterable<A | B>;
};

export declare const scan: {
    
    <B, A>(b: B, f: (b: B, a: A) => B): (self: Iterable<A>) => Iterable<B>;
    
    <A, B>(self: Iterable<A>, b: B, f: (b: B, a: A) => B): Iterable<B>;
};

export declare const isEmpty: <A>(self: Iterable<A>) => self is Iterable<never>;

export declare const size: <A>(self: Iterable<A>) => number;

export declare const head: <A>(self: Iterable<A>) => Option<A>;

export declare const headUnsafe: <A>(self: Iterable<A>) => A;

export declare const take: {
    
    (n: number): <A>(self: Iterable<A>) => Iterable<A>;
    
    <A>(self: Iterable<A>, n: number): Iterable<A>;
};

export declare const takeWhile: {
    
    <A, B extends A>(refinement: (a: NoInfer<A>, i: number) => a is B): (self: Iterable<A>) => Iterable<B>;
    
    <A>(predicate: (a: NoInfer<A>, i: number) => boolean): (self: Iterable<A>) => Iterable<A>;
    
    <A, B extends A>(self: Iterable<A>, refinement: (a: A, i: number) => a is B): Iterable<B>;
    
    <A>(self: Iterable<A>, predicate: (a: A, i: number) => boolean): Iterable<A>;
};

export declare const drop: {
    
    (n: number): <A>(self: Iterable<A>) => Iterable<A>;
    
    <A>(self: Iterable<A>, n: number): Iterable<A>;
};

export declare const findFirst: {
    
    <A, B>(f: (a: NoInfer<A>, i: number) => Option<B>): (self: Iterable<A>) => Option<B>;
    
    <A, B extends A>(refinement: (a: NoInfer<A>, i: number) => a is B): (self: Iterable<A>) => Option<B>;
    
    <A>(predicate: (a: NoInfer<A>, i: number) => boolean): (self: Iterable<A>) => Option<A>;
    
    <A, B>(self: Iterable<A>, f: (a: A, i: number) => Option<B>): Option<B>;
    
    <A, B extends A>(self: Iterable<A>, refinement: (a: A, i: number) => a is B): Option<B>;
    
    <A>(self: Iterable<A>, predicate: (a: A, i: number) => boolean): Option<A>;
};

export declare const findLast: {
    
    <A, B>(f: (a: NoInfer<A>, i: number) => Option<B>): (self: Iterable<A>) => Option<B>;
    
    <A, B extends A>(refinement: (a: NoInfer<A>, i: number) => a is B): (self: Iterable<A>) => Option<B>;
    
    <A>(predicate: (a: NoInfer<A>, i: number) => boolean): (self: Iterable<A>) => Option<A>;
    
    <A, B>(self: Iterable<A>, f: (a: A, i: number) => Option<B>): Option<B>;
    
    <A, B extends A>(self: Iterable<A>, refinement: (a: A, i: number) => a is B): Option<B>;
    
    <A>(self: Iterable<A>, predicate: (a: A, i: number) => boolean): Option<A>;
};

export declare const zip: {
    
    <B>(that: Iterable<B>): <A>(self: Iterable<A>) => Iterable<[A, B]>;
    
    <A, B>(self: Iterable<A>, that: Iterable<B>): Iterable<[A, B]>;
};

export declare const zipWith: {
    
    <B, A, C>(that: Iterable<B>, f: (a: A, b: B) => C): (self: Iterable<A>) => Iterable<C>;
    
    <A, B, C>(self: Iterable<A>, that: Iterable<B>, f: (a: A, b: B) => C): Iterable<C>;
};

export declare const intersperse: {
    
    <B>(middle: B): <A>(self: Iterable<A>) => Iterable<A | B>;
    
    <A, B>(self: Iterable<A>, middle: B): Iterable<A | B>;
};

export declare const containsWith: <A>(isEquivalent: (self: A, that: A) => boolean) => {
    (a: A): (self: Iterable<A>) => boolean;
    (self: Iterable<A>, a: A): boolean;
};

export declare const contains: {
    
    <A>(a: A): (self: Iterable<A>) => boolean;
    
    <A>(self: Iterable<A>, a: A): boolean;
};

export declare const chunksOf: {
    
    (n: number): <A>(self: Iterable<A>) => Iterable<Array<A>>;
    
    <A>(self: Iterable<A>, n: number): Iterable<Array<A>>;
};

export declare const groupWith: {
    
    <A>(isEquivalent: (self: A, that: A) => boolean): (self: Iterable<A>) => Iterable<NonEmptyArray<A>>;
    
    <A>(self: Iterable<A>, isEquivalent: (self: A, that: A) => boolean): Iterable<NonEmptyArray<A>>;
};

export declare const group: <A>(self: Iterable<A>) => Iterable<NonEmptyArray<A>>;

export declare const groupBy: {
    
    <A, K extends string | symbol>(f: (a: A) => K): (self: Iterable<A>) => Record.ReadonlyRecord.GroupByResult<K, NonEmptyArray<A>>;
    
    <A, K extends string | symbol>(self: Iterable<A>, f: (a: A) => K): Record.ReadonlyRecord.GroupByResult<K, NonEmptyArray<A>>;
};

export declare const empty: <A = never>() => Iterable<A>;

export declare const of: <A>(a: A) => Iterable<A>;

export declare const map: {
    
    <A, B>(f: (a: NoInfer<A>, i: number) => B): (self: Iterable<A>) => Iterable<B>;
    
    <A, B>(self: Iterable<A>, f: (a: NoInfer<A>, i: number) => B): Iterable<B>;
};

export declare const flatMap: {
    
    <A, B>(f: (a: NoInfer<A>, i: number) => Iterable<B>): (self: Iterable<A>) => Iterable<B>;
    
    <A, B>(self: Iterable<A>, f: (a: NoInfer<A>, i: number) => Iterable<B>): Iterable<B>;
};

export declare const flatten: <A>(self: Iterable<Iterable<A>>) => Iterable<A>;

export declare const filterMap: {
    
    <A, B, X>(f: (input: A, i: number) => Result<B, X>): (self: Iterable<A>) => Iterable<B>;
    
    <A, B, X>(self: Iterable<A>, f: (input: A, i: number) => Result<B, X>): Iterable<B>;
};

export declare const filterMapWhile: {
    
    <A, B, X>(f: (input: A, i: number) => Result<B, X>): (self: Iterable<A>) => Iterable<B>;
    
    <A, B, X>(self: Iterable<A>, f: (input: A, i: number) => Result<B, X>): Iterable<B>;
};

export declare const getSomes: <A>(self: Iterable<Option<A>>) => Iterable<A>;

export declare const getFailures: <R0, L>(self: Iterable<Result<R0, L>>) => Iterable<L>;

export declare const getSuccesses: <R0, L>(self: Iterable<Result<R0, L>>) => Iterable<R0>;

export declare const filter: {
    
    <A, B extends A>(refinement: (a: NoInfer<A>, i: number) => a is B): (self: Iterable<A>) => Iterable<B>;
    
    <A>(predicate: (a: NoInfer<A>, i: number) => boolean): (self: Iterable<A>) => Iterable<A>;
    
    <A, B extends A>(self: Iterable<A>, refinement: (a: A, i: number) => a is B): Iterable<B>;
    
    <A>(self: Iterable<A>, predicate: (a: A, i: number) => boolean): Iterable<A>;
};

export declare const flatMapNullishOr: {
    
    <A, B>(f: (a: A) => B): (self: Iterable<A>) => Iterable<NonNullable<B>>;
    
    <A, B>(self: Iterable<A>, f: (a: A) => B): Iterable<NonNullable<B>>;
};

export declare const some: {
    
    <A>(predicate: (a: A, i: number) => boolean): (self: Iterable<A>) => boolean;
    
    <A>(self: Iterable<A>, predicate: (a: A, i: number) => boolean): boolean;
};

export declare const unfold: <B, A>(b: B, f: (b: B) => Option<readonly [A, B]>) => Iterable<A>;

export declare const forEach: {
    
    <A>(f: (a: A, i: number) => void): (self: Iterable<A>) => void;
    
    <A>(self: Iterable<A>, f: (a: A, i: number) => void): void;
};

export declare const reduce: {
    
    <B, A>(b: B, f: (b: B, a: A, i: number) => B): (self: Iterable<A>) => B;
    
    <A, B>(self: Iterable<A>, b: B, f: (b: B, a: A, i: number) => B): B;
};

export declare const dedupeAdjacentWith: {
    
    <A>(isEquivalent: (self: A, that: A) => boolean): (self: Iterable<A>) => Iterable<A>;
    
    <A>(self: Iterable<A>, isEquivalent: (self: A, that: A) => boolean): Iterable<A>;
};

export declare const dedupeAdjacent: <A>(self: Iterable<A>) => Iterable<A>;

export declare const cartesianWith: {
    
    <A, B, C>(that: Iterable<B>, f: (a: A, b: B) => C): (self: Iterable<A>) => Iterable<C>;
    
    <A, B, C>(self: Iterable<A>, that: Iterable<B>, f: (a: A, b: B) => C): Iterable<C>;
};

export declare const cartesian: {
    
    <B>(that: Iterable<B>): <A>(self: Iterable<A>) => Iterable<[A, B]>;
    
    <A, B>(self: Iterable<A>, that: Iterable<B>): Iterable<[A, B]>;
};

export declare const countBy: {
    
    <A>(predicate: (a: NoInfer<A>, i: number) => boolean): (self: Iterable<A>) => number;
    
    <A>(self: Iterable<A>, predicate: (a: A, i: number) => boolean): number;
};
