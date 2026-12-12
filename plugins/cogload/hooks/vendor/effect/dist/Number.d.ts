
import * as Equ from "./Equivalence.js";
import * as Option from "./Option.js";
import * as order from "./Order.js";
import type { Ordering } from "./Ordering.js";
import * as Reducer from "./Reducer.js";

export declare const Number: NumberConstructor;

export declare const isNumber: (input: unknown) => input is number;

export declare const sum: {
    
    (that: number): (self: number) => number;
    
    (self: number, that: number): number;
};

export declare const multiply: {
    
    (that: number): (self: number) => number;
    
    (self: number, that: number): number;
};

export declare const subtract: {
    
    (that: number): (self: number) => number;
    
    (self: number, that: number): number;
};

export declare const divide: {
    
    (that: number): (self: number) => Option.Option<number>;
    
    (self: number, that: number): Option.Option<number>;
};

export declare const divideUnsafe: {
    
    (that: number): (self: number) => number;
    
    (self: number, that: number): number;
};

export declare const increment: (n: number) => number;

export declare const decrement: (n: number) => number;

export declare const Order: order.Order<number>;

export declare const Equivalence: Equ.Equivalence<number>;

export declare const isLessThan: {
    
    (that: number): (self: number) => boolean;
    
    (self: number, that: number): boolean;
};

export declare const isLessThanOrEqualTo: {
    
    (that: number): (self: number) => boolean;
    
    (self: number, that: number): boolean;
};

export declare const isGreaterThan: {
    
    (that: number): (self: number) => boolean;
    
    (self: number, that: number): boolean;
};

export declare const isGreaterThanOrEqualTo: {
    
    (that: number): (self: number) => boolean;
    
    (self: number, that: number): boolean;
};

export declare const between: {
    
    (options: {
        minimum: number;
        maximum: number;
    }): (self: number) => boolean;
    
    (self: number, options: {
        minimum: number;
        maximum: number;
    }): boolean;
};

export declare const clamp: {
    
    (options: {
        minimum: number;
        maximum: number;
    }): (self: number) => number;
    
    (self: number, options: {
        minimum: number;
        maximum: number;
    }): number;
};

export declare const min: {
    
    (that: number): (self: number) => number;
    
    (self: number, that: number): number;
};

export declare const max: {
    
    (that: number): (self: number) => number;
    
    (self: number, that: number): number;
};

export declare const sign: (n: number) => Ordering;

export declare const sumAll: (collection: Iterable<number>) => number;

export declare const multiplyAll: (collection: Iterable<number>) => number;

export declare const remainder: {
    
    (divisor: number): (self: number) => number;
    
    (self: number, divisor: number): number;
};

export declare const nextPow2: (n: number) => number;

export declare const parse: (s: string) => Option.Option<number>;

export declare const round: {
    
    (precision: number): (self: number) => number;
    
    (self: number, precision: number): number;
};

export declare const ReducerSum: Reducer.Reducer<number>;

export declare const ReducerMultiply: Reducer.Reducer<number>;

export declare const ReducerMax: Reducer.Reducer<number>;

export declare const ReducerMin: Reducer.Reducer<number>;
