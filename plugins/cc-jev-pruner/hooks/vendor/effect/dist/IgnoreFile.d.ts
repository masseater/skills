import * as PathFilter from "./PathFilter.js";
import * as Result from "./Result.js";
declare const ParseError_base: new <A extends Record<string, any> = {}>(args: import("./Types.js").VoidIfEmpty<{ readonly [P in keyof A as P extends "_tag" ? never : P]: A[P]; }>) => import("./Cause.js").YieldableError & {
    readonly _tag: "IgnoreFileParseError";
} & Readonly<A>;

export declare class ParseError extends ParseError_base<{
    readonly line: number;
    readonly pattern: string;
    readonly message: string;
}> {
}

export declare const gitignore: (source: string, options?: {
    
    readonly scope?: string | undefined;
}) => PathFilter.PathFilter;

export declare const dockerignore: (source: string) => Result.Result<PathFilter.PathFilter, ParseError>;
export {};
