/** @hime5 cc-jev-pruner.hooks-tokens.digits-per-token */
const DIGITS_PER_TOKEN = 2;
/** @hime5 cc-jev-pruner.hooks-tokens.letters-per-token */
const LETTERS_PER_TOKEN = 6;
/** @hime5 cc-jev-pruner.hooks-tokens.symbol-tokens */
const SYMBOL_TOKENS = 0.9;
/** @hime5 cc-jev-pruner.hooks-tokens.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-tokens.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.hooks-tokens.whitespace */
const WHITESPACE: ReadonlySet<string> = new Set([
  "\t",
  "\n",
  "\v",
  "\f",
  "\r",
  " ",
  "\u00A0",
  "\u1680",
  "\u2000",
  "\u2001",
  "\u2002",
  "\u2003",
  "\u2004",
  "\u2005",
  "\u2006",
  "\u2007",
  "\u2008",
  "\u2009",
  "\u200A",
  "\u2028",
  "\u2029",
  "\u202F",
  "\u205F",
  "\u3000",
  "\uFEFF",
]);

/** @hime5 cc-jev-pruner.hooks-tokens.kind */
type Kind = "alpha" | "digits" | "space" | "other";

/** @hime5 cc-jev-pruner.hooks-tokens.count */
interface Count {
  readonly tokens: number;
  readonly digits: number;
}

const kindOf = (char: string): Kind => {
  if ((char >= "A" && char <= "Z") || (char >= "a" && char <= "z")) {
    return "alpha";
  }
  if (char >= "0" && char <= "9") {
    return "digits";
  }
  if (WHITESPACE.has(char)) {
    return "space";
  }
  return "other";
};

const runTokens = (kind: Kind, length: number): number => {
  if (kind === "alpha") {
    return ONE + Math.floor((length - ONE) / LETTERS_PER_TOKEN);
  }
  if (kind === "digits") {
    return length / DIGITS_PER_TOKEN;
  }
  return NONE;
};

const isRun = (kind: Kind): boolean => kind === "alpha" || kind === "digits";

const symbolTokens = (kind: Kind): number => {
  if (kind === "other") {
    return SYMBOL_TOKENS;
  }
  return NONE;
};

class Scan {
  #tokens = NONE;
  #digits = NONE;
  #run: Kind = "space";
  #length = NONE;

  public add(char: string): void {
    const kind = kindOf(char);
    this.#digits += Number(kind === "digits");
    if (kind === this.#run && isRun(kind)) {
      this.#length += ONE;
      return;
    }
    this.#tokens += runTokens(this.#run, this.#length);
    this.#tokens += symbolTokens(kind);
    this.#run = kind;
    this.#length = ONE;
  }

  public count(): Count {
    return { tokens: this.#tokens + runTokens(this.#run, this.#length), digits: this.#digits };
  }
}

const countOf = (text: string): Count => {
  const scan = new Scan();
  for (const char of text) {
    scan.add(char);
  }
  return scan.count();
};

export const estimateTokens = (text: string): number => Math.ceil(countOf(text).tokens);

export const estimateStateTokens = (text: string): number => {
  const { tokens, digits } = countOf(text);
  return Math.ceil(tokens) + digits / DIGITS_PER_TOKEN;
};
