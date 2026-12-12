
import * as Combiner from "./Combiner.js";
import * as Equ from "./Equivalence.js";
import * as Option from "./Option.js";
import * as order from "./Order.js";
import type { Ordering } from "./Ordering.js";
import * as Reducer from "./Reducer.js";

export declare const BigInt: BigIntConstructor;

export declare const isBigInt: (u: unknown) => u is bigint;

export declare const sum: {
    
    (that: bigint): (self: bigint) => bigint;
    
    (self: bigint, that: bigint): bigint;
};

export declare const multiply: {
    
    (that: bigint): (self: bigint) => bigint;
    
    (self: bigint, that: bigint): bigint;
};

export declare const subtract: {
    
    (that: bigint): (self: bigint) => bigint;
    
    (self: bigint, that: bigint): bigint;
};

export declare const divide: {
    
    (that: bigint): (self: bigint) => Option.Option<bigint>;
    
    (self: bigint, that: bigint): Option.Option<bigint>;
};

export declare const divideUnsafe: {
    
    (that: bigint): (self: bigint) => bigint;
    
    (self: bigint, that: bigint): bigint;
};

export declare const increment: (n: bigint) => bigint;

export declare const decrement: (n: bigint) => bigint;

export declare const Order: order.Order<bigint>;

export declare const Equivalence: Equ.Equivalence<bigint>;

export declare const isLessThan: {
    
    (that: bigint): (self: bigint) => boolean;
    
    (self: bigint, that: bigint): boolean;
};

export declare const isLessThanOrEqualTo: {
    
    (that: bigint): (self: bigint) => boolean;
    
    (self: bigint, that: bigint): boolean;
};

export declare const isGreaterThan: {
    
    (that: bigint): (self: bigint) => boolean;
    
    (self: bigint, that: bigint): boolean;
};

export declare const isGreaterThanOrEqualTo: {
    
    (that: bigint): (self: bigint) => boolean;
    
    (self: bigint, that: bigint): boolean;
};

export declare const between: {
    
    (options: {
        minimum: bigint;
        maximum: bigint;
    }): (self: bigint) => boolean;
    
    (self: bigint, options: {
        minimum: bigint;
        maximum: bigint;
    }): boolean;
};

export declare const clamp: {
    
    (options: {
        minimum: bigint;
        maximum: bigint;
    }): (self: bigint) => bigint;
    
    (self: bigint, options: {
        minimum: bigint;
        maximum: bigint;
    }): bigint;
};

export declare const min: {
    
    (that: bigint): (self: bigint) => bigint;
    
    (self: bigint, that: bigint): bigint;
};

export declare const max: {
    
    (that: bigint): (self: bigint) => bigint;
    
    (self: bigint, that: bigint): bigint;
};

export declare const sign: (n: bigint) => Ordering;

export declare const abs: (n: bigint) => bigint;

export declare const gcd: {
    
    (that: bigint): (self: bigint) => bigint;
    
    (self: bigint, that: bigint): bigint;
};

export declare const lcm: {
    
    (that: bigint): (self: bigint) => bigint;
    
    (self: bigint, that: bigint): bigint;
};

export declare const sqrtUnsafe: (n: bigint) => bigint;

export declare const sqrt: (n: bigint) => Option.Option<bigint>;

export declare const nthRoot: {
    
    (degree: number): (self: bigint) => Option.Option<bigint>;
    
    (self: bigint, degree: number): Option.Option<bigint>;
};

export declare const nthRootUnsafe: {
    
    (degree: number): (self: bigint) => bigint;
    
    (self: bigint, degree: number): bigint;
};

export declare const sumAll: (collection: Iterable<bigint>) => bigint;

export declare const multiplyAll: (collection: Iterable<bigint>) => bigint;

export declare const toNumber: (b: bigint) => Option.Option<number>;

export declare const fromString: (s: string) => Option.Option<bigint>;

export declare function fromNumber(n: number): Option.Option<bigint>;

export declare const remainder: {
    
    (divisor: bigint): (self: bigint) => bigint;
    
    (self: bigint, divisor: bigint): bigint;
};

export declare const ReducerSum: Reducer.Reducer<bigint>;

export declare const ReducerMultiply: Reducer.Reducer<bigint>;

export declare const CombinerMax: Combiner.Combiner<bigint>;

export declare const CombinerMin: Combiner.Combiner<bigint>;
