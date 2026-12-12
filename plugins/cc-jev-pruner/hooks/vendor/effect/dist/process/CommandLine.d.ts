import * as Redacted from "../Redacted.js";
import * as Result from "../Result.js";

export type Format = "posix" | "powershell" | "windows";

export type Word = string | Redacted.Redacted<string>;

export type TemplateExpressionItem = string | number | boolean | Redacted.Redacted<string>;

export type TemplateExpression = TemplateExpressionItem | ReadonlyArray<TemplateExpressionItem>;
declare const CommandLineError_base: new <A extends Record<string, any> = {}>(args: import("../Types.js").VoidIfEmpty<{ readonly [P in keyof A as P extends "_tag" ? never : P]: A[P]; }>) => import("../Cause.js").YieldableError & {
    readonly _tag: "CommandLineError";
} & Readonly<A>;

export declare class CommandLineError extends CommandLineError_base<{
    readonly reason: "NulCharacter" | "InvalidArgument" | "InvalidEscape" | "UnterminatedQuote" | "UnsupportedSyntax";
    readonly message: string;
}> {
}

export declare const quote: (word: Word, options?: {
    readonly format?: Format | undefined;
}) => Result.Result<string, CommandLineError>;

export declare const join: (words: ReadonlyArray<Word>, options?: {
    readonly format?: Format | undefined;
}) => Result.Result<string, CommandLineError>;

export declare const display: (words: ReadonlyArray<Word>, options?: {
    readonly format?: Format | undefined;
}) => string;

export declare const template: (strings: TemplateStringsArray, ...expressions: ReadonlyArray<TemplateExpression>) => Result.Result<Array<Word>, CommandLineError>;
export {};
