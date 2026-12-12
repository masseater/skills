
import * as Option from "../Option.js";

export declare const getType: (path: string) => Option.Option<string>;

export declare const getExtension: (type: string) => Option.Option<string>;

export declare const getAllExtensions: (type: string) => Option.Option<ReadonlySet<string>>;
