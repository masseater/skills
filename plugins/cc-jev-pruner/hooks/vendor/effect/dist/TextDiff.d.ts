import * as Result from "./Result.js";
declare const TextDiffErrorTypeId = "~effect/TextDiff/TextDiffError";

export type Edit<A> = EditEqual<A> | EditInsert<A> | EditDelete<A>;

export interface EditEqual<A> {
    readonly _tag: "Equal";
    readonly items: ReadonlyArray<A>;
}

export interface EditInsert<A> {
    readonly _tag: "Insert";
    readonly items: ReadonlyArray<A>;
}

export interface EditDelete<A> {
    readonly _tag: "Delete";
    readonly items: ReadonlyArray<A>;
}

export interface Hunk {
    readonly beforeStart: number;
    readonly beforeLines: number;
    readonly afterStart: number;
    readonly afterLines: number;
    readonly lines: ReadonlyArray<HunkLine>;
}

export interface HunkLine {
    readonly _tag: "Equal" | "Delete" | "Insert";
    readonly text: string;
    readonly ranges?: ReadonlyArray<readonly [start: number, end: number]> | undefined;
}
declare const TextDiffError_base: new <A extends Record<string, any> = {}>(args: import("./Types.js").VoidIfEmpty<{ readonly [P in keyof A as P extends "_tag" ? never : P]: A[P]; }>) => import("./Cause.js").YieldableError & {
    readonly _tag: "TextDiffError";
} & Readonly<A>;

export declare class TextDiffError extends TextDiffError_base<{
    readonly message: string;
}> {
    readonly [TextDiffErrorTypeId]: typeof TextDiffErrorTypeId;
}

export declare const isTextDiffError: (u: unknown) => u is TextDiffError;

export declare const diffWith: <A>(isEquivalent: (self: A, that: A) => boolean) => (before: ReadonlyArray<A>, after: ReadonlyArray<A>, options?: {
    
    readonly maxEdits?: number | undefined;
}) => Array<Edit<A>>;

export declare const diff: <A>(before: ReadonlyArray<A>, after: ReadonlyArray<A>, options?: {
    
    readonly maxEdits?: number | undefined;
}) => Array<Edit<A>>;

export declare const lines: (before: string, after: string, options?: {
    
    readonly maxEdits?: number | undefined;
}) => Array<Edit<string>>;

export declare const codePoints: (before: string, after: string, options?: {
    
    readonly maxEdits?: number | undefined;
}) => Array<Edit<string>>;

export declare const apply: <A>(before: ReadonlyArray<A>, edits: ReadonlyArray<Edit<A>>) => Result.Result<Array<A>, TextDiffError>;

export declare const applyText: (before: string, edits: ReadonlyArray<Edit<string>>) => Result.Result<string, TextDiffError>;

export declare const invert: <A>(edits: ReadonlyArray<Edit<A>>) => Array<Edit<A>>;

export declare const hunks: (edits: ReadonlyArray<Edit<string>>, options?: {
    
    readonly context?: number | undefined;
    
    readonly inline?: boolean | undefined;
    
    readonly inlineMaxEdits?: number | undefined;
}) => Array<Hunk>;

export declare const unified: (edits: ReadonlyArray<Edit<string>>, options?: {
    
    readonly context?: number | undefined;
    
    readonly fromFile?: string | undefined;
    
    readonly toFile?: string | undefined;
}) => string;
export {};
