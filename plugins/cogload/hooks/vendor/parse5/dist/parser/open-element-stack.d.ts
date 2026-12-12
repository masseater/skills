import { TAG_ID as $, NS } from '../common/html.js';
import type { TreeAdapter, TreeAdapterTypeMap } from '../tree-adapters/interface.js';
export interface StackHandler<T extends TreeAdapterTypeMap> {
    onItemPush: (node: T['parentNode'], tid: number, isTop: boolean) => void;
    onItemPop: (node: T['parentNode'], isTop: boolean) => void;
}

export declare class OpenElementStack<T extends TreeAdapterTypeMap> {
    private treeAdapter;
    private handler;
    items: T['parentNode'][];
    tagIDs: $[];
    current: T['parentNode'] | undefined;
    
    stackTop: number;
    
    depth: number;
    tmplCount: number;
    currentTagId: number | undefined;
    private indexed;
    
    private below;
    private above;
    private keys;
    
    private keyPrev;
    private keyNext;
    
    private keyTops;
    private nameKeys;
    
    private specials;
    private listItemBoundaries;
    private scopeBoundaries;
    
    private htmlSlots;
    private formattingSlots;
    get currentTmplContentOrNode(): T['parentNode'];
    constructor(document: T['document'], treeAdapter: TreeAdapter<T>, handler: StackHandler<T>);
    
    _indexOf(element: T['element']): number;
    
    slotBelow(idx: number): number;
    
    slotAbove(idx: number): number;
    private _isInTemplate;
    private _updateCurrentElement;
    private _nameKey;
    
    private _indexAll;
    
    private _index;
    
    private _link;
    
    private _unindex;
    
    private _move;
    
    indexOfTopmost(tagID: $): number;
    
    indexOfTopmostOf(tagIDs: readonly $[]): number;
    
    indexOfTopmostByName(ns: NS, tagName: string): number;
    
    indexOfTopmostHtmlElement(): number;
    
    private _hasAbove;
    
    hasSpecialElementAbove(idx: number): boolean;
    
    hasListItemBoundaryAbove(idx: number): boolean;
    push(element: T['element'], tagID: $): void;
    
    private _popCurrent;
    pop(): void;
    replace(oldElement: T['element'], newElement: T['element']): void;
    
    replaceFormattingElement(formattingIdx: number, furthestBlockIdx: number, element: T['element'], tagID: $): void;
    popUntilTagNamePopped(tagName: $): void;
    shortenToLength(idx: number): void;
    popUntilElementPopped(element: T['element']): void;
    popUntilNumberedHeaderPopped(): void;
    popUntilTableCellPopped(): void;
    popAllUpToHtmlElement(): void;
    clearBackToTableContext(): void;
    clearBackToTableBodyContext(): void;
    clearBackToTableRowContext(): void;
    remove(element: T['element']): void;
    
    removeAt(idx: number): void;
    tryPeekProperlyNestedBodyElement(): T['element'] | null;
    contains(element: T['element']): boolean;
    getCommonAncestor(element: T['element']): T['element'] | null;
    isRootHtmlElementCurrent(): boolean;
    
    private _isInScope;
    
    private _scanScope;
    
    hasInScope(tagName: $, element?: T['element'] | null): boolean;
    hasInListItemScope(tagName: $): boolean;
    hasInButtonScope(tagName: $): boolean;
    hasNumberedHeaderInScope(): boolean;
    hasInTableScope(tagName: $): boolean;
    hasTableBodyContextInTableScope(): boolean;
    hasInSelectScope(tagName: $): boolean;
    generateImpliedEndTags(): void;
    generateImpliedEndTagsThoroughly(): void;
    generateImpliedEndTagsWithExclusion(exclusionId: $): void;
}
