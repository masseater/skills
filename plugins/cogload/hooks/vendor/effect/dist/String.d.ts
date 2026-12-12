
import type { NonEmptyArray } from "./Array.js";
import * as Equ from "./Equivalence.js";
import * as Option from "./Option.js";
import * as order from "./Order.js";
import type * as Ordering from "./Ordering.js";
import type { Refinement } from "./Predicate.js";
import * as Reducer from "./Reducer.js";

export declare const String: StringConstructor;

export declare const isString: Refinement<unknown, string>;

export declare const Order: order.Order<string>;

export declare const Equivalence: Equ.Equivalence<string>;

export declare const empty: "";

export type Concat<A extends string, B extends string> = `${A}${B}`;

export declare const concat: {
    
    <B extends string>(that: B): <A extends string>(self: A) => Concat<A, B>;
    
    <A extends string, B extends string>(self: A, that: B): Concat<A, B>;
};

export declare const toUpperCase: <S extends string>(self: S) => Uppercase<S>;

export declare const toLowerCase: <T extends string>(self: T) => Lowercase<T>;

export declare const capitalize: <T extends string>(self: T) => Capitalize<T>;

export declare const uncapitalize: <T extends string>(self: T) => Uncapitalize<T>;

export declare const replace: {
    
    (searchValue: string | RegExp, replaceValue: string): (self: string) => string;
    
    (self: string, searchValue: string | RegExp, replaceValue: string): string;
};

export type Trim<A extends string> = TrimEnd<TrimStart<A>>;

export declare const trim: <A extends string>(self: A) => Trim<A>;

export type TrimStart<A extends string> = A extends `${" " | "\n" | "\t" | "\r"}${infer B}` ? TrimStart<B> : A;

export declare const trimStart: <A extends string>(self: A) => TrimStart<A>;

export type TrimEnd<A extends string> = A extends `${infer B}${" " | "\n" | "\t" | "\r"}` ? TrimEnd<B> : A;

export declare const trimEnd: <A extends string>(self: A) => TrimEnd<A>;

export declare const slice: {
    
    (start?: number, end?: number): (self: string) => string;
    
    (self: string, start?: number, end?: number): string;
};

export declare const isEmpty: (self: string) => self is "";

export declare const isNonEmpty: (self: string) => boolean;

export declare const isWellFormed: (self: string) => boolean;

export declare const hasNonWhitespace: (self: string) => boolean;

export declare const length: (self: string) => number;

export declare const split: {
    
    (separator: string | RegExp): (self: string) => NonEmptyArray<string>;
    
    (self: string, separator: string | RegExp): NonEmptyArray<string>;
};

export declare const includes: {
    
    (searchString: string, position?: number): (self: string) => boolean;
    
    (self: string, searchString: string, position?: number): boolean;
};

export declare const startsWith: {
    
    (searchString: string, position?: number): (self: string) => boolean;
    
    (self: string, searchString: string, position?: number): boolean;
};

export declare const endsWith: {
    
    (searchString: string, position?: number): (self: string) => boolean;
    
    (self: string, searchString: string, position?: number): boolean;
};

export declare const charCodeAt: {
    
    (index: number): (self: string) => Option.Option<number>;
    
    (self: string, index: number): Option.Option<number>;
};

export declare const substring: {
    
    (start: number, end?: number): (self: string) => string;
    
    (self: string, start: number, end?: number): string;
};

export declare const at: {
    
    (index: number): (self: string) => Option.Option<string>;
    
    (self: string, index: number): Option.Option<string>;
};

export declare const charAt: {
    
    (index: number): (self: string) => Option.Option<string>;
    
    (self: string, index: number): Option.Option<string>;
};

export declare const codePointAt: {
    
    (index: number): (self: string) => Option.Option<number>;
    
    (self: string, index: number): Option.Option<number>;
};

export declare const indexOf: {
    
    (searchString: string, position?: number): (self: string) => Option.Option<number>;
    
    (self: string, searchString: string, position?: number): Option.Option<number>;
};

export declare const lastIndexOf: {
    
    (searchString: string, position?: number): (self: string) => Option.Option<number>;
    
    (self: string, searchString: string, position?: number): Option.Option<number>;
};

export declare const localeCompare: {
    
    (that: string, locales?: Array<string>, options?: Intl.CollatorOptions): (self: string) => Ordering.Ordering;
    
    (self: string, that: string, locales?: Array<string>, options?: Intl.CollatorOptions): Ordering.Ordering;
};

export declare const match: {
    
    (regExp: RegExp | string): (self: string) => Option.Option<RegExpMatchArray>;
    
    (self: string, regExp: RegExp | string): Option.Option<RegExpMatchArray>;
};

export declare const matchAll: {
    
    (regExp: RegExp): (self: string) => IterableIterator<RegExpMatchArray>;
    
    (self: string, regExp: RegExp): IterableIterator<RegExpMatchArray>;
};

export declare const normalize: (form?: "NFC" | "NFD" | "NFKC" | "NFKD") => (self: string) => string;

export declare const toWellFormed: (self: string) => string;

export declare const padEnd: {
    
    (maxLength: number, fillString?: string): (self: string) => string;
    
    (self: string, maxLength: number, fillString?: string): string;
};

export declare const padStart: {
    
    (maxLength: number, fillString?: string): (self: string) => string;
    
    (self: string, maxLength: number, fillString?: string): string;
};

export declare const repeat: {
    
    (count: number): (self: string) => string;
    
    (self: string, count: number): string;
};

export declare const replaceAll: {
    
    (searchValue: string | RegExp, replaceValue: string): (self: string) => string;
    
    (self: string, searchValue: string | RegExp, replaceValue: string): string;
};

export declare const search: {
    
    (regExp: RegExp | string): (self: string) => Option.Option<number>;
    
    (self: string, regExp: RegExp | string): Option.Option<number>;
};

export declare const toLocaleLowerCase: (locale?: string | Array<string>) => (self: string) => string;

export declare const toLocaleUpperCase: (locale?: string | Array<string>) => (self: string) => string;

export declare const takeLeft: {
    
    (n: number): (self: string) => string;
    
    (self: string, n: number): string;
};

export declare const takeRight: {
    
    (n: number): (self: string) => string;
    
    (self: string, n: number): string;
};

export declare const linesIterator: (self: string) => LinesIterator;

export declare const linesWithSeparators: (s: string) => LinesIterator;

export declare const stripMarginWith: {
    
    (marginChar: string): (self: string) => string;
    
    (self: string, marginChar: string): string;
};

export declare const stripMargin: (self: string) => string;

export declare const snakeToCamel: (self: string) => string;

export declare const snakeToPascal: (self: string) => string;

export declare const snakeToKebab: (self: string) => string;

export declare const camelToSnake: (self: string) => string;

export declare const pascalToSnake: (self: string) => string;

export declare const kebabToSnake: (self: string) => string;
declare class LinesIterator implements IterableIterator<string> {
    private index;
    private readonly length;
    readonly s: string;
    readonly stripped: boolean;
    constructor(s: string, stripped?: boolean);
    next(): IteratorResult<string>;
    [Symbol.iterator](): IterableIterator<string>;
    private get done();
}

export declare const noCase: {
    
    (options?: {
        readonly splitRegExp?: RegExp | ReadonlyArray<RegExp> | undefined;
        readonly stripRegExp?: RegExp | ReadonlyArray<RegExp> | undefined;
        readonly delimiter?: string | undefined;
        readonly transform?: (part: string, index: number, parts: ReadonlyArray<string>) => string;
    }): (self: string) => string;
    
    (self: string, options?: {
        readonly splitRegExp?: RegExp | ReadonlyArray<RegExp> | undefined;
        readonly stripRegExp?: RegExp | ReadonlyArray<RegExp> | undefined;
        readonly delimiter?: string | undefined;
        readonly transform?: (part: string, index: number, parts: ReadonlyArray<string>) => string;
    }): string;
};

export declare const pascalCase: (self: string) => string;

export declare const camelCase: (self: string) => string;

export declare const constantCase: (self: string) => string;

export declare const configCase: (self: string) => string;

export declare const kebabCase: (self: string) => string;

export declare const snakeCase: (self: string) => string;

export declare const ReducerConcat: Reducer.Reducer<string>;
export {};
