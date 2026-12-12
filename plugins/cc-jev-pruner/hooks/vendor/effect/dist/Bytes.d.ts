
import * as Equ from "./Equivalence.js";
import * as order from "./Order.js";

export declare const concat: (chunks: ReadonlyArray<Uint8Array>) => Uint8Array<ArrayBuffer>;

export declare const Equivalence: Equ.Equivalence<Uint8Array>;

export declare const Order: order.Order<Uint8Array>;
