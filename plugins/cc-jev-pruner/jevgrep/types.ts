import { Option } from "effect";

export type Mode = "python" | "typescript" | "go" | "rust" | "text";

export interface Range {
  readonly startLine: number;
  readonly endLine: number;
}

export interface ByteSpan {
  readonly start: number;
  readonly end: number;
}

export interface EvidenceRange extends Range {
  readonly bytes: Option.Option<ByteSpan>;
}

export interface Excerpt {
  readonly range: EvidenceRange;
  readonly source: string;
}

export interface ReadingLead {
  readonly name: string;
  readonly range: EvidenceRange;
  readonly score: number;
}

export interface CallLead {
  readonly caller: string;
  readonly name: string;
  readonly range: Range;
  readonly unknownEarlierBases: readonly string[];
}

export interface SourceDecision {
  readonly range: EvidenceRange;
  readonly score: number;
}

export interface FileEvidence {
  readonly path: string;
  readonly contentHash: string;
  readonly score: number;
  readonly priority: Option.Option<number>;
  readonly roles: readonly string[];
  readonly leads: readonly ReadingLead[];
  readonly selected: readonly EvidenceRange[];
  readonly rendered: readonly EvidenceRange[];
  readonly excerpts: readonly Excerpt[];
  readonly presentationExcerpts: Option.Option<readonly Excerpt[]>;
  readonly selectedPresentationExcerpts: Option.Option<readonly Excerpt[]>;
  readonly presentationSelected: Option.Option<readonly EvidenceRange[]>;
  readonly sourceDecisions: readonly SourceDecision[];
  readonly callLeads: readonly CallLead[];
  readonly sourceOmitted: boolean;
}

export interface Snapshot {
  readonly path: string;
  readonly contentHash: string;
  readonly source: string;
}

export interface Candidate {
  readonly path: string;
  readonly contentHash: string;
  readonly score: number;
}

export interface Tally {
  readonly kind: string;
  readonly count: number;
}

export type Status = "complete" | "incomplete" | "interrupted";

export interface RepositoryContext {
  readonly instructionFiles: readonly string[];
  readonly lookupIncomplete: boolean;
}

export interface RetrievalResult {
  readonly root: string;
  readonly query: string;
  readonly status: Status;
  readonly files: readonly FileEvidence[];
  readonly issues: readonly Tally[];
  readonly warnings: readonly Tally[];
  readonly providerFailure: Option.Option<string>;
  readonly repositoryContext: RepositoryContext;
}

export interface FilesystemPolicy {
  readonly hidden: boolean;
  readonly noIgnore: boolean;
  readonly includeDependencies: boolean;
  readonly exclude: readonly string[];
}

export const emptyEvidence = (candidate: Candidate): FileEvidence => ({
  ...candidate,
  priority: Option.none(),
  roles: [],
  leads: [],
  selected: [],
  rendered: [],
  excerpts: [],
  presentationExcerpts: Option.none(),
  selectedPresentationExcerpts: Option.none(),
  presentationSelected: Option.none(),
  sourceDecisions: [],
  callLeads: [],
  sourceOmitted: false,
});
