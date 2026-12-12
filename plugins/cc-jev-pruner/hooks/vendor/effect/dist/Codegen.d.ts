import type * as SchemaRepresentation from "./SchemaRepresentation.js";

export interface Binding {
    readonly _tag: "Binding";
    readonly preferredName: string;
    readonly toString: () => never;
}

export interface DeclarationBinding extends Binding {
    readonly name: string;
}

export type Fragment = string | Binding | {
    readonly _tag: "Parts";
    readonly parts: ReadonlyArray<Fragment>;
    readonly toString: () => never;
} | {
    readonly _tag: "Deferred";
    readonly render: (render: Render) => string;
    readonly toString: () => never;
};

export type Render = (fragment: Fragment) => string;

export type CodeHole = Fragment | number | ReadonlyArray<CodeHole> | undefined | null | false;

export interface Import {
    readonly module: string;
    readonly kind: "Namespace" | "Default" | "Named";
    readonly imported: string;
    readonly local: string;
    readonly typeOnly: boolean;
    readonly attributes: string;
}

export declare function importNamespace(module: string, local: string, options?: {
    readonly typeOnly?: boolean | undefined;
}): Binding;

export declare function importNamed(module: string, name: string, options?: {
    readonly typeOnly?: boolean | undefined;
}): Binding;

export declare function importDefault(module: string, local: string, options?: {
    readonly typeOnly?: boolean | undefined;
}): Binding;

export declare const code: (strings: TemplateStringsArray, ...values: ReadonlyArray<CodeHole>) => Fragment;

export declare const join: (values: ReadonlyArray<CodeHole>, separator: string) => Fragment;

export declare const deferred: (render: (render: Render) => string) => Fragment;

export declare function indent(content: CodeHole): Fragment;

export declare const literal: (value: string | number | bigint | boolean | null | undefined) => string;

export declare function propertyKey(name: string): string;

export declare function docComment(text: string | ReadonlyArray<string>): string;

export interface Scope {
    readonly _tag: "Scope";
}

export declare class Module {
    #private;
    
    constructor(reserved?: ReadonlyArray<string>);
    
    scope(parent?: Scope): Scope;
    
    declare(preferredName: string, options?: {
        readonly exact?: boolean | undefined;
        readonly scope?: Scope | undefined;
    }): DeclarationBinding;
    
    define(binding: Binding, fragments: ReadonlyArray<Fragment>, dependencies?: ReadonlyArray<Binding>): this;
    
    addSchemas(schemas: Readonly<Record<string, SchemaRepresentation.Representation>>, options?: {
        readonly references?: SchemaRepresentation.References | undefined;
        readonly typeOnly?: boolean | undefined;
    }): ReadonlyMap<string, DeclarationBinding>;
    
    addImport(input: Import): Binding;
    
    provideImport(input: Import): Binding;
    
    addSideEffect(module: string, attributes?: string): this;
    
    add(fragment: Fragment): this;
    
    finalize(roots?: ReadonlyArray<Fragment>): {
        readonly names: ReadonlyMap<Binding, string>;
        readonly declarations: ReadonlyArray<{
            readonly binding: Binding;
            readonly fragments: ReadonlyArray<string>;
        }>;
        readonly roots: ReadonlyArray<string>;
        readonly imports: ReadonlyArray<string>;
        readonly body: ReadonlyArray<string>;
    };
    
    print(): string;
}
