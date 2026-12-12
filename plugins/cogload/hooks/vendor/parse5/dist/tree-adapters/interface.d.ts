import type { DOCUMENT_MODE, NS } from '../common/html.js';
import type { Attribute, ElementLocation } from '../common/token.js';
export interface TreeAdapterTypeMap<Node = unknown, ParentNode = unknown, ChildNode = unknown, Document = unknown, DocumentFragment = unknown, Element = unknown, CommentNode = unknown, TextNode = unknown, Template = unknown, DocumentType = unknown> {
    node: Node;
    parentNode: ParentNode;
    childNode: ChildNode;
    document: Document;
    documentFragment: DocumentFragment;
    element: Element;
    commentNode: CommentNode;
    textNode: TextNode;
    template: Template;
    documentType: DocumentType;
}

export interface ElementCreationContext<T extends TreeAdapterTypeMap = TreeAdapterTypeMap> {
    
    intendedParent: T['parentNode'];
    
    formElement: T['element'] | null;
    
    isInTemplate: boolean;
}

export interface TreeAdapter<T extends TreeAdapterTypeMap = TreeAdapterTypeMap> {
    
    adoptAttributes(recipient: T['element'], attrs: Attribute[]): void;
    
    appendChild(parentNode: T['parentNode'], newNode: T['childNode']): void;
    
    createCommentNode(data: string): T['commentNode'];
    
    createTextNode(value: string): T['textNode'];
    
    createDocument(): T['document'];
    
    createDocumentFragment(): T['documentFragment'];
    
    createElement(tagName: string, namespaceURI: NS, attrs: Attribute[]): T['element'];
    
    detachNode(node: T['childNode']): void;
    
    getAttrList(element: T['element']): Attribute[];
    
    getChildNodes(node: T['parentNode']): T['childNode'][];
    
    getCommentNodeContent(commentNode: T['commentNode']): string;
    
    getDocumentMode(document: T['document']): DOCUMENT_MODE;
    
    getDocumentTypeNodeName(doctypeNode: T['documentType']): string;
    
    getDocumentTypeNodePublicId(doctypeNode: T['documentType']): string;
    
    getDocumentTypeNodeSystemId(doctypeNode: T['documentType']): string;
    
    getFirstChild(node: T['parentNode']): T['childNode'] | null;
    
    getNamespaceURI(element: T['element']): NS;
    
    getNodeSourceCodeLocation(node: T['node']): ElementLocation | undefined | null;
    
    getParentNode(node: T['node']): T['parentNode'] | null;
    
    getTagName(element: T['element']): string;
    
    getTextNodeContent(textNode: T['textNode']): string;
    
    getTemplateContent(templateElement: T['template']): T['documentFragment'];
    
    insertBefore(parentNode: T['parentNode'], newNode: T['childNode'], referenceNode: T['childNode']): void;
    
    insertText(parentNode: T['parentNode'], text: string): void;
    
    insertTextBefore(parentNode: T['parentNode'], text: string, referenceNode: T['childNode']): void;
    
    isCommentNode(node: T['node']): node is T['commentNode'];
    
    isDocumentTypeNode(node: T['node']): node is T['documentType'];
    
    isElementNode(node: T['node']): node is T['element'];
    
    isTextNode(node: T['node']): node is T['textNode'];
    
    setDocumentMode(document: T['document'], mode: DOCUMENT_MODE): void;
    
    setDocumentType(document: T['document'], name: string, publicId: string, systemId: string): void;
    
    setNodeSourceCodeLocation(node: T['node'], location: ElementLocation | null): void;
    
    updateNodeSourceCodeLocation(node: T['node'], location: Partial<ElementLocation>): void;
    
    setTemplateContent(templateElement: T['template'], contentElement: T['documentFragment']): void;
    
    onElementCreated?: (element: T['element'], context: ElementCreationContext<T>) => void;
    
    onItemPush?: (item: T['element']) => void;
    
    onItemPop?: (item: T['element'], newTop: T['parentNode']) => void;
}
