
import * as Equ from "./Equivalence.js";
import type { LazyArg } from "./Function.js";
import * as order from "./Order.js";
import * as Reducer from "./Reducer.js";

export declare const Boolean: BooleanConstructor;

export declare const isBoolean: (input: unknown) => input is boolean;

export declare const match: {
    
    <A, B = A>(options: {
        readonly onFalse: LazyArg<A>;
        readonly onTrue: LazyArg<B>;
    }): (value: boolean) => A | B;
    
    <A, B>(value: boolean, options: {
        readonly onFalse: LazyArg<A>;
        readonly onTrue: LazyArg<B>;
    }): A | B;
};

export declare const Order: order.Order<boolean>;

export declare const Equivalence: Equ.Equivalence<boolean>;

export declare const not: (self: boolean) => boolean;

export declare const and: {
    
    (that: boolean): (self: boolean) => boolean;
    
    (self: boolean, that: boolean): boolean;
};

export declare const nand: {
    
    (that: boolean): (self: boolean) => boolean;
    
    (self: boolean, that: boolean): boolean;
};

export declare const or: {
    
    (that: boolean): (self: boolean) => boolean;
    
    (self: boolean, that: boolean): boolean;
};

export declare const nor: {
    
    (that: boolean): (self: boolean) => boolean;
    
    (self: boolean, that: boolean): boolean;
};

export declare const xor: {
    
    (that: boolean): (self: boolean) => boolean;
    
    (self: boolean, that: boolean): boolean;
};

export declare const eqv: {
    
    (that: boolean): (self: boolean) => boolean;
    
    (self: boolean, that: boolean): boolean;
};

export declare const implies: {
    
    (that: boolean): (self: boolean) => boolean;
    
    (self: boolean, that: boolean): boolean;
};

export declare const every: (collection: Iterable<boolean>) => boolean;

export declare const some: (collection: Iterable<boolean>) => boolean;

export declare const ReducerAnd: Reducer.Reducer<boolean>;

export declare const ReducerOr: Reducer.Reducer<boolean>;
