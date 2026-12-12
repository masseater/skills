import type * as Effect from "./Effect.js";
import type * as Filter from "./Filter.js";
import * as Internal from "./internal/arbitrary/runner.js";
import type { Pipeable } from "./Pipeable.js";
import { type Predicate, type Refinement } from "./Predicate.js";
import type * as Schema_ from "./Schema.js";
import type * as Types from "./Types.js";

export declare const TypeId: TypeId;

export type TypeId = "~effect/arbitrary/Arbitrary";

export interface Arbitrary<out A> extends Pipeable {
    readonly [TypeId]: TypeId;
    readonly "~A": Types.Covariant<A>;
}

export interface SchemaOptions<A> {
    readonly shrink?: ((value: A) => ReadonlyArray<A>) | undefined;
}

export interface ArrayOptions {
    readonly minLength?: number | undefined;
    readonly maxLength?: number | undefined;
}

export declare const isArbitrary: (u: unknown) => u is Arbitrary<unknown>;

export interface SampleOptions {
    readonly count?: number | undefined;
    readonly size?: number | undefined;
    readonly maxDiscards?: number | undefined;
    readonly seed?: string | number | undefined;
}

export type GenerationDiagnostic = UnsupportedPatternDiagnostic;

export interface UnsupportedPatternDiagnostic {
    readonly _tag: "UnsupportedPattern";
    readonly path: ReadonlyArray<PropertyKey>;
    readonly source: string;
    readonly flags: string;
}

export interface SampleError {
    readonly _tag: "SampleError";
    readonly generated: number;
    readonly discards: number;
    readonly seed: string | number;
    readonly diagnostics: ReadonlyArray<GenerationDiagnostic>;
}

export type Replay = string;

export interface CheckOptions {
    readonly runs?: number | undefined;
    readonly concurrency?: number | undefined;
    readonly size?: number | undefined;
    readonly maxDiscards?: number | undefined;
    readonly maxShrinks?: number | undefined;
    readonly seed?: string | number | undefined;
    readonly replay?: Replay | undefined;
}

export interface GlobalOptions {
    readonly check?: Omit<CheckOptions, "replay"> | undefined;
    readonly sample?: SampleOptions | undefined;
}

export declare const configureGlobal: typeof Internal.configureGlobal;

export interface ReturnedFalse {
    readonly _tag: "ReturnedFalse";
}

export interface PropertyError<out E> {
    readonly _tag: "PropertyError";
    readonly error: E;
}

export type PropertyFailure<E> = ReturnedFalse | PropertyError<E>;

export interface Passed {
    readonly _tag: "Passed";
    readonly runs: number;
    readonly discards: number;
}

export interface Falsified<out A, out E> {
    readonly _tag: "Falsified";
    readonly initialInput: A;
    readonly shrunkInput: A;
    readonly failure: PropertyFailure<E>;
    readonly runs: number;
    readonly discards: number;
    readonly shrinks: number;
    readonly replay: Replay;
}

export interface Exhausted {
    readonly _tag: "Exhausted";
    readonly runs: number;
    readonly discards: number;
    readonly seed: string | number;
    readonly diagnostics: ReadonlyArray<GenerationDiagnostic>;
}

export interface ReplayMismatch {
    readonly _tag: "ReplayMismatch";
    readonly reason: "AttemptDiscarded" | "PropertyPassed" | "ShrinkPathUnavailable" | "ShrinkPassed";
}

export type CheckResult<A, E> = Passed | Falsified<A, E> | Exhausted | ReplayMismatch;

export declare function formatCheckFailure<A, E>(result: CheckResult<A, E>): string | undefined;

export declare function schema<S extends Schema_.Constraint>(schema: S, options?: SchemaOptions<S["Type"]>): Arbitrary<S["Type"]>;

export declare function Constant<const A>(value: A): Arbitrary<A>;

export declare const array: <A>(item: Arbitrary<A>, options?: ArrayOptions) => Arbitrary<Array<A>>;

export declare const map: {
    
    <A, B>(f: (value: A) => B): (self: Arbitrary<A>) => Arbitrary<B>;
    
    <A, B>(self: Arbitrary<A>, f: (value: A) => B): Arbitrary<B>;
};

export declare const filter: {
    
    <A, B extends A>(refinement: Refinement<A, B>): (self: Arbitrary<A>) => Arbitrary<B>;
    
    <A>(predicate: Predicate<A>): <B extends A>(self: Arbitrary<B>) => Arbitrary<B>;
    
    <A, B extends A>(self: Arbitrary<A>, refinement: Refinement<A, B>): Arbitrary<B>;
    
    <A>(self: Arbitrary<A>, predicate: Predicate<A>): Arbitrary<A>;
};

export declare const filterMap: {
    
    <A, B, X>(f: Filter.Filter<A, B, X>): (self: Arbitrary<A>) => Arbitrary<B>;
    
    <A, B, X>(self: Arbitrary<A>, f: Filter.Filter<A, B, X>): Arbitrary<B>;
};

export declare const flatMap: {
    
    <A, B>(f: (value: A) => Arbitrary<B>): (self: Arbitrary<A>) => Arbitrary<B>;
    
    <A, B>(self: Arbitrary<A>, f: (value: A) => Arbitrary<B>): Arbitrary<B>;
};

export declare function all<const Input extends Iterable<Arbitrary<any>> | Record<PropertyKey, Arbitrary<any>>>(input: Input): Arbitrary<[
    Input
] extends [ReadonlyArray<Arbitrary<any>>] ? {
    -readonly [K in keyof Input]: [Input[K]] extends [Arbitrary<infer A>] ? A : never;
} : [Input] extends [Iterable<Arbitrary<infer A>>] ? Array<A> : [Input] extends [Record<PropertyKey, Arbitrary<any>>] ? {
    -readonly [K in keyof Input]: [Input[K]] extends [Arbitrary<infer A>] ? A : never;
} : never>;

export declare function sampleEffect<A>(self: Arbitrary<A>, options?: SampleOptions): Effect.Effect<ReadonlyArray<A>, SampleError>;

export declare function checkEffect<A, E = never, R = never>(self: Arbitrary<A>, property: (value: A) => boolean | Effect.Effect<boolean, E, R>, options?: CheckOptions): Effect.Effect<CheckResult<A, E>, never, R>;
