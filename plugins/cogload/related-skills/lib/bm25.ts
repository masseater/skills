import { tokenize } from "./tokenize.ts";

const K1 = 1.2;
const B = 0.75;

interface Field {
  readonly counts: ReadonlyMap<string, number>;
  readonly length: number;
}

interface FieldIndex {
  readonly docs: readonly Field[];
  readonly averageLength: number;
  readonly frequency: ReadonlyMap<string, number>;
}

function fieldOf(text: string): Field {
  const counts = new Map<string, number>();
  const tokens = tokenize(text);
  for (const token of tokens) {counts.set(token, (counts.get(token) ?? 0) + 1);}
  return { counts, length: tokens.length };
}

function indexOf(texts: readonly string[]): FieldIndex {
  const docs = texts.map(fieldOf);
  const frequency = new Map<string, number>();
  for (const doc of docs) {
    for (const token of doc.counts.keys()) {frequency.set(token, (frequency.get(token) ?? 0) + 1);}
  }
  const total = docs.reduce((sum, doc) => sum + doc.length, 0);
  return { docs, averageLength: docs.length === 0 ? 0 : total / docs.length, frequency };
}

function scoreField(index: FieldIndex, doc: Field, terms: readonly string[]): number {
  const size = index.docs.length;
  let score = 0;
  for (const term of terms) {
    const count = doc.counts.get(term);
    if (count === undefined) {continue;}
    const df = index.frequency.get(term) ?? 0;
    const idf = Math.log(1 + (size - df + 0.5) / (df + 0.5));
    const norm = 1 - B + (B * doc.length) / (index.averageLength || 1);
    score += (idf * count * (K1 + 1)) / (count + K1 * norm);
  }
  return score;
}

export interface Searchable {
  readonly name: string;
  readonly description: string;
  readonly body: string;
}

export interface Hit<T> {
  readonly item: T;
  readonly score: number;
}

const HEAD_WEIGHT = 2;
const BODY_WEIGHT = 1;

export function rank<T extends Searchable>(items: readonly T[], query: string): Hit<T>[] {
  const terms = [...new Set(tokenize(query))];
  if (terms.length === 0) {return [];}
  const heads = indexOf(
    items.map((item) => `${item.name.replaceAll("-", " ")} ${item.description}`),
  );
  const bodies = indexOf(items.map((item) => item.body));
  return items
    .map((item, position) => {
      const head = heads.docs[position];
      const body = bodies.docs[position];
      const score =
        (head === undefined ? 0 : HEAD_WEIGHT * scoreField(heads, head, terms)) +
        (body === undefined ? 0 : BODY_WEIGHT * scoreField(bodies, body, terms));
      return { item, score };
    })
    .filter((hit) => hit.score > 0)
    .sort((left, right) => right.score - left.score);
}
