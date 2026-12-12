
export interface Formatter<in Value, out Format = string> {
    (value: Value): Format;
}

export declare function format(input: unknown, options?: {
    readonly space?: number | string | undefined;
    readonly ignoreToString?: boolean | undefined;
}): string;

export declare function formatJson(input: unknown, options?: {
    readonly space?: number | string | undefined;
}): string;
