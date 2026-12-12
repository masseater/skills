
import type * as Cause from "./Cause.js";
import * as Context from "./Context.js";
import type * as Effect from "./Effect.js";
import type * as Option from "./Option.js";
import type { PlatformError } from "./PlatformError.js";
import type * as Queue from "./Queue.js";
import * as Schema from "./Schema.js";
import type * as Scope from "./Scope.js";
declare const TypeId = "~effect/Terminal";

export interface Terminal {
    readonly [TypeId]: typeof TypeId;
    
    readonly columns: Effect.Effect<number>;
    
    readonly rows: Effect.Effect<number>;
    
    readonly size: Effect.Effect<Queue.Dequeue<Size, Cause.Done>, never, Scope.Scope>;
    
    readonly readInput: Effect.Effect<Queue.Dequeue<UserInput, Cause.Done>, never, Scope.Scope>;
    
    readonly readLine: Effect.Effect<string, QuitError>;
    
    readonly display: (text: string) => Effect.Effect<void, PlatformError>;
}

export interface Size {
    readonly columns: number;
    readonly rows: number;
}

export interface Key {
    
    readonly name: string;
    
    readonly ctrl: boolean;
    
    readonly meta: boolean;
    
    readonly shift: boolean;
}

export interface UserInput {
    
    readonly input: Option.Option<string>;
    
    readonly key: Key;
}
declare const QuitErrorTypeId = "~effect/Terminal/QuitError";
declare const QuitError_base: Schema.Class<QuitError, Schema.Struct<{
    readonly _tag: Schema.tag<"QuitError">;
}>, Cause.YieldableError>;

export declare class QuitError extends QuitError_base {
    
    readonly [QuitErrorTypeId] = "~effect/Terminal/QuitError";
}

export declare const isQuitError: (u: unknown) => u is QuitError;

export declare const Terminal: Context.Service<Terminal, Terminal>;

export declare const make: (impl: Omit<Terminal, typeof TypeId>) => Terminal;
export {};
