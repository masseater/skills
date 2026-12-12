import type { TagToken } from '../common/token.js';
import type { TreeAdapterTypeMap } from '../tree-adapters/interface.js';
export declare enum EntryType {
    Marker = 0,
    Element = 1
}
interface MarkerEntry<T extends TreeAdapterTypeMap> {
    type: EntryType.Marker;
    older: Entry<T> | null;
    newer: Entry<T> | null;
    
    outerIndex: RegionIndex<T> | null;
}

interface SameTagLink<T extends TreeAdapterTypeMap> {
    olderSameTag: ElementEntry<T> | null;
}
export interface ElementEntry<T extends TreeAdapterTypeMap> extends SameTagLink<T> {
    type: EntryType.Element;
    element: T['element'];
    token: TagToken;
    older: Entry<T> | null;
    newer: Entry<T> | null;
    
    ark: Ark<T> | null;
    
    newerSameTag: SameTagLink<T> | null;
}
export type Entry<T extends TreeAdapterTypeMap> = MarkerEntry<T> | ElementEntry<T>;

interface Ark<T extends TreeAdapterTypeMap> {
    entries: ElementEntry<T>[];
    key: string;
}

interface RegionIndex<T extends TreeAdapterTypeMap> {
    arks: Map<string, Ark<T>>;
    tagNames: Map<string, SameTagLink<T>>;
}
export declare class FormattingElementList<T extends TreeAdapterTypeMap> {
    newest: Entry<T> | null;
    bookmark: Entry<T> | null;
    
    private index;
    
    private elementEntries;
    
    private _insertElementEntry;
    private _addToIndex;
    insertMarker(): void;
    pushElement(element: T['element'], token: TagToken): void;
    insertElementAfterBookmark(element: T['element'], token: TagToken): void;
    removeEntry(entry: ElementEntry<T>): void;
    replaceElement(entry: ElementEntry<T>, element: T['element']): void;
    
    clearToLastMarker(): void;
    getElementEntryInScopeWithTagName(tagName: string): ElementEntry<T> | null;
    getElementEntry(element: T['element']): ElementEntry<T> | undefined;
}
export {};
