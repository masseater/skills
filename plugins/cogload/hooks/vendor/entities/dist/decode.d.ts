
export declare enum DecodingMode {
    
    Legacy = 0,
    
    Strict = 1,
    
    Attribute = 2
}

export declare function decodeHTML(htmlString: string, mode?: DecodingMode): string;

export declare function decodeHTMLAttribute(htmlAttribute: string): string;

export declare function decodeHTMLStrict(htmlString: string): string;

export declare function decodeXML(xmlString: string): string;

export interface EntityErrorProducer {
    missingSemicolonAfterCharacterReference(): void;
    absenceOfDigitsInNumericCharacterReference(consumedCharacters: number): void;
    
    validateNumericCharacterReference(code: number): void;
}

declare abstract class EntityDecoderBase {
    
    protected readonly emitCodePoint: (cp: number, consumed: number) => void;
    
    protected readonly errors?: EntityErrorProducer | undefined;
    
    protected state: number;
    
    protected consumed: number;
    
    protected result: number;
    
    protected decodeMode: DecodingMode;
    
    protected readonly replaceNumericCodePoint: (codePoint: number) => number;
    constructor(
    
    emitCodePoint: (cp: number, consumed: number) => void, 
    
    errors?: EntityErrorProducer | undefined);
    
    private stateNumericStart;
    
    private stateNumericHex;
    
    private stateNumericDecimal;
    
    private emitNumericEntity;
    
    startEntity(decodeMode: DecodingMode): void;
    
    write(input: string, offset: number): number;
    
    protected abstract stateNamedEntity(input: string, offset: number): number;
    
    protected abstract endNamedEntity(): number;
    
    end(): number;
}

export declare class HtmlEntityDecoder extends EntityDecoderBase {
    
    private runLength;
    
    private readonly nameBuffer;
    
    private emitSlot;
    startEntity(decodeMode: DecodingMode): void;
    protected stateNamedEntity(input: string, offset: number): number;
    protected endNamedEntity(): number;
}

export declare class XmlEntityDecoder extends EntityDecoderBase {
    protected readonly replaceNumericCodePoint: (codePoint: number) => number;
    protected stateNamedEntity(input: string, offset: number): number;
    protected endNamedEntity(): number;
}
export { replaceCodePoint, replaceCodePointXML } from "./decode-codepoint.js";
