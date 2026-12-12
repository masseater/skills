import { type Inspectable } from "./Inspectable.js";
import { type Pipeable } from "./Pipeable.js";
declare const TypeId = "~effect/Glob";

export interface Glob extends Pipeable, Inspectable {
    readonly [TypeId]: typeof TypeId;
    readonly pattern: string;
    readonly dot: boolean;
}

export declare const make: (pattern: string, options?: {
    
    readonly dot?: boolean | undefined;
}) => Glob;

export declare const match: {
    
    (path: string): (self: Glob) => boolean;
    
    (self: Glob, path: string): boolean;
};

export declare const escape: (input: string) => string;
export {};
